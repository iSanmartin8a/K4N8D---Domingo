import { useCallback, useEffect, useRef, useState } from 'react'
import { store } from './store/index.ts'
import type { CalendarEvent, Category, DateKey, MediaItem } from './types.ts'

const upsert = <T extends { id: string }>(rows: T[], row: T) =>
  rows.some(({ id }) => id === row.id) ? rows.map((old) => (old.id === row.id ? row : old)) : [...rows, row]
const without = <T extends { id: string }>(rows: T[], id: string) => rows.filter((row) => row.id !== id)

/** Datos en memoria. Las acciones guardan primero y fallan si no se pudo. */
export function useData(from: DateKey, to: DateKey) {
  const [categories, setCategories] = useState<Category[]>([])
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [media, setMedia] = useState<MediaItem[]>([])
  const [failed, setFailed] = useState(false)
  const latest = useRef(0)

  const load = useCallback(async () => {
    const request = ++latest.current
    try {
      const [nextCategories, nextEvents, nextMedia] = await Promise.all([
        store.listCategories(),
        store.listEvents(from, to),
        store.listMedia(),
      ])
      if (request !== latest.current) return
      setCategories(nextCategories)
      setEvents(nextEvents)
      setMedia(nextMedia)
      setFailed(false)
    } catch (error) {
      console.error(error)
      if (request === latest.current) setFailed(true)
    }
  }, [from, to])

  useEffect(() => {
    void load()
    // Al volver a la pestaña, trae lo añadido desde otro dispositivo.
    const refresh = () => document.visibilityState === 'visible' && void load()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [load])

  return {
    categories,
    events,
    media,
    failed,
    reload: load,
    async saveCategory(category: Category) {
      await store.saveCategory(category)
      setCategories((rows) => upsert(rows, category))
    },
    async deleteCategory(id: string) {
      await store.deleteCategory(id)
      setCategories((rows) => without(rows, id))
      setEvents((rows) => rows.map((row) => (row.categoryId === id ? { ...row, categoryId: null } : row)))
    },
    async saveEvent(event: CalendarEvent) {
      await store.saveEvent(event)
      setEvents((rows) => upsert(rows, event))
    },
    async deleteEvent(id: string) {
      await store.deleteEvent(id)
      setEvents((rows) => without(rows, id))
    },
    async saveMedia(item: MediaItem, upload: Blob | null, previousPoster: string | null) {
      const saved = upload ? { ...item, posterUrl: await store.uploadPoster(upload) } : item
      await store.saveMedia([saved])
      setMedia((rows) => upsert(rows, saved))
      if (previousPoster && previousPoster !== saved.posterUrl) await discardPoster(previousPoster)
    },
    /** Marca o desmarca; con `replaced`, le quita el sitio a otra en el mismo guardado. */
    async setFavorite(id: string, favorite: boolean, replaced?: string) {
      const changed = media
        .filter((item) => item.id === id || item.id === replaced)
        .map((item) => ({ ...item, favorite: item.id === id && favorite }))
      await store.saveMedia(changed)
      setMedia((rows) => changed.reduce(upsert, rows))
    },
    async deleteMedia(item: MediaItem) {
      await store.deleteMedia(item.id)
      setMedia((rows) => without(rows, item.id))
      if (item.posterUrl) await discardPoster(item.posterUrl)
    },
  }
}

/** La ficha ya está guardada: si falla, solo queda una imagen huérfana. */
const discardPoster = (url: string) => store.deletePoster(url).catch(console.error)

export type Data = ReturnType<typeof useData>
