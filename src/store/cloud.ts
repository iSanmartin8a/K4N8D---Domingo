import type { SupabaseClient } from '@supabase/supabase-js'
import type { CalendarEvent, MediaItem } from '../types.ts'
import type { Store } from './index.ts'

type EventRow = {
  id: string
  category_id: string | null
  title: string
  notes: string
  start_date: string
  end_date: string
  start_time: string | null
  end_time: string | null
  yearly: boolean
}
type MediaRow = {
  id: string
  kind: MediaItem['kind']
  title: string
  creator: string | null
  year: number | null
  poster_url: string | null
  finished_on: string
  start_time: string | null
  source_id: string | null
  favorite: boolean
}

const toEvent = (row: EventRow): CalendarEvent => ({
  id: row.id,
  categoryId: row.category_id,
  title: row.title,
  notes: row.notes,
  startDate: row.start_date,
  endDate: row.end_date,
  // Postgres devuelve 'HH:MM:SS'.
  startTime: row.start_time?.slice(0, 5) ?? null,
  endTime: row.end_time?.slice(0, 5) ?? null,
  yearly: row.yearly,
})
const fromEvent = (event: CalendarEvent): EventRow => ({
  id: event.id,
  category_id: event.categoryId,
  title: event.title,
  notes: event.notes,
  start_date: event.startDate,
  end_date: event.endDate,
  start_time: event.startTime,
  end_time: event.endTime,
  yearly: event.yearly,
})
const toMedia = (row: MediaRow): MediaItem => ({
  id: row.id,
  kind: row.kind,
  title: row.title,
  creator: row.creator,
  year: row.year,
  posterUrl: row.poster_url,
  finishedOn: row.finished_on,
  startTime: row.start_time?.slice(0, 5) ?? null,
  sourceId: row.source_id,
  favorite: row.favorite,
})
const fromMedia = (item: MediaItem): MediaRow => ({
  id: item.id,
  kind: item.kind,
  title: item.title,
  creator: item.creator,
  year: item.year,
  poster_url: item.posterUrl,
  finished_on: item.finishedOn,
  start_time: item.startTime ?? null,
  source_id: item.sourceId,
  favorite: item.favorite ?? false,
})

const PAGE = 1000 // máximo de filas por respuesta de Supabase

export function cloudStore(supabase: SupabaseClient): Store {
  async function check(request: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await request
    if (error) throw new Error(error.message)
  }
  async function all<T>(
    page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
  ) {
    const rows: T[] = []
    for (;;) {
      const { data, error } = await page(rows.length, rows.length + PAGE - 1)
      if (error) throw new Error(error.message)
      const batch = data as T[]
      rows.push(...batch)
      if (batch.length < PAGE) return rows
    }
  }
  const remove = (table: string, id: string) => check(supabase.from(table).delete().eq('id', id))
  const posters = supabase.storage.from('posters')

  return {
    listCategories: () =>
      all((a, b) => supabase.from('categories').select('id,name,color').order('created_at').order('id').range(a, b)),
    saveCategory: ({ id, name, color }) => check(supabase.from('categories').upsert({ id, name, color })),
    deleteCategory: (id) => remove('categories', id),

    listEvents: async (from, to) =>
      (
        await all<EventRow>((a, b) =>
          supabase
            .from('events')
            .select('id,category_id,title,notes,start_date,end_date,start_time,end_time,yearly')
            .lte('start_date', to)
            .or(`end_date.gte.${from},yearly.is.true`)
            .order('start_date')
            .order('id')
            .range(a, b),
        )
      ).map(toEvent),
    saveEvent: (event) => check(supabase.from('events').upsert(fromEvent(event))),
    deleteEvent: (id) => remove('events', id),

    listMedia: async () =>
      (
        await all<MediaRow>((a, b) =>
          supabase
            .from('media')
            .select('id,kind,title,creator,year,poster_url,finished_on,start_time,source_id,favorite')
            .order('finished_on')
            .order('id')
            .range(a, b),
        )
      ).map(toMedia),
    saveMedia: (items) => check(supabase.from('media').upsert(items.map(fromMedia))),
    deleteMedia: (id) => remove('media', id),

    uploadPoster: async (image) => {
      const { data } = await supabase.auth.getSession()
      if (!data.session) throw new Error('Sin sesión')
      const path = `${data.session.user.id}/${crypto.randomUUID()}.jpg`
      await check(posters.upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000' }))
      return posters.getPublicUrl(path).data.publicUrl
    },
    deletePoster: async (url) => {
      const prefix = posters.getPublicUrl('').data.publicUrl.replace(/\/*$/, '/')
      if (url.startsWith(prefix)) await check(posters.remove([url.slice(prefix.length)]))
    },
  }
}
