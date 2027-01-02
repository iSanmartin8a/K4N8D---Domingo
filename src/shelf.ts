import { yearOf } from './dates.ts'
import type { DateKey, MediaItem, MediaKind } from './types.ts'

export const MAX_FAVORITES = 5

export const favoritesOf = (media: MediaItem[], kind: MediaKind) =>
  media.filter((item) => item.kind === kind && item.favorite)

/** Lo que se ve en la estantería: las favoritas, sean del año que sean, y luego el resto del año. */
export function shelfItems(media: MediaItem[], kind: MediaKind, year: number, today: DateKey) {
  // Primero lo que viene, empezando por lo más cercano; después, lo último.
  const byDate = (a: MediaItem, b: MediaItem) => {
    const isNext = a.finishedOn > today
    if (isNext !== b.finishedOn > today) return isNext ? -1 : 1
    return isNext ? a.finishedOn.localeCompare(b.finishedOn) : b.finishedOn.localeCompare(a.finishedOn)
  }
  const rest = media.filter((item) => item.kind === kind && !item.favorite && yearOf(item.finishedOn) === year)
  return [...favoritesOf(media, kind).sort(byDate), ...rest.sort(byDate)]
}
