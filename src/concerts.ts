import { toMinutes } from './dates.ts'
import { COLORS, type CalendarEvent, type Category, type MediaItem } from './types.ts'

// Un concierto se guarda una sola vez, en la estantería. El calendario lo pinta
// además como un evento, hecho al vuelo: editarlo o borrarlo vale para los dos.
const PREFIX = 'concert:'
const LENGTH = 120 // min que ocupa en la semana; la hora de fin no se sabe ni se enseña

export const CONCERTS: Category = { id: 'concert', name: 'Conciertos', color: 'violet' }

/** Los colores que se pueden elegir: el de los conciertos es solo suyo. */
export const CATEGORY_COLORS = COLORS.filter((color) => color !== CONCERTS.color)

export const concertEvents = (media: MediaItem[]): CalendarEvent[] =>
  media
    .filter((item) => item.kind === 'concert')
    .map((item) => {
      // '24:00' para que uno de última hora no salga también al día siguiente.
      const end = item.startTime ? Math.min(toMinutes(item.startTime) + LENGTH, 1440) : 0
      return {
        id: PREFIX + item.id,
        categoryId: CONCERTS.id,
        title: item.title,
        notes: item.creator ?? '',
        startDate: item.finishedOn,
        endDate: item.finishedOn,
        startTime: item.startTime ?? null,
        endTime: item.startTime ? `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}` : null,
        yearly: false,
      }
    })

export const isConcert = (event: CalendarEvent) => event.id.startsWith(PREFIX)
export const concertOf = (event: CalendarEvent, media: MediaItem[]) =>
  isConcert(event) ? media.find((item) => PREFIX + item.id === event.id) : undefined
