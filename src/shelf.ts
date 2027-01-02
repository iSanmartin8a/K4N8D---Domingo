import { yearOf } from './dates.ts'
import type { DateKey, MediaItem, MediaKind } from './types.ts'

export const MAX_FAVORITES = 5

const ofYear = (media: MediaItem[], kind: MediaKind, year: number) =>
  media.filter((item) => item.kind === kind && yearOf(item.finishedOn) === year)

/** Cada año tiene las suyas. */
export const favoritesOf = (media: MediaItem[], kind: MediaKind, year: number) =>
  ofYear(media, kind, year).filter((item) => item.favorite)

/** Al cambiar una ficha de año conserva la estrella solo si allí queda sitio. */
export function keepsFavorite(item: MediaItem, media: MediaItem[]) {
  const saved = media.find(({ id }) => id === item.id)
  if (!saved?.favorite) return false
  const others = favoritesOf(media, item.kind, yearOf(item.finishedOn)).filter(({ id }) => id !== item.id)
  return yearOf(saved.finishedOn) === yearOf(item.finishedOn) || others.length < MAX_FAVORITES
}

/** Lo que se ve en la estantería de un año: las favoritas y luego el resto. */
export function shelfItems(media: MediaItem[], kind: MediaKind, year: number, today: DateKey) {
  return ofYear(media, kind, year).sort((a, b) => {
    if (!a.favorite !== !b.favorite) return a.favorite ? -1 : 1
    // Primero lo que viene, empezando por lo más cercano; después, lo último.
    const isNext = a.finishedOn > today
    if (isNext !== b.finishedOn > today) return isNext ? -1 : 1
    return isNext ? a.finishedOn.localeCompare(b.finishedOn) : b.finishedOn.localeCompare(a.finishedOn)
  })
}
