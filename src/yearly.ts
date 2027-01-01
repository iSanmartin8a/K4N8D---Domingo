import { addDays, addMonths, diffDays, yearOf } from './dates.ts'
import type { CalendarEvent, DateKey } from './types.ts'

// Un evento anual se guarda una sola vez, con su primera fecha. Las repeticiones se
// hacen al vuelo, así que editarlo o borrarlo vale para todos los años.
const SEPARATOR = '@'

/** Cambia cada evento anual por sus repeticiones dentro del rango. El 29 de febrero pasa al 28 si hace falta. */
export function expandYearly(events: CalendarEvent[], from: DateKey, to: DateKey): CalendarEvent[] {
  return events.flatMap((event) => {
    if (!event.yearly) return event
    const length = diffDays(event.startDate, event.endDate)
    const first = yearOf(event.startDate)
    const repeats: CalendarEvent[] = []
    for (let year = Math.max(first, yearOf(addDays(from, -length))); year <= yearOf(to); year++) {
      const startDate = addMonths(event.startDate, 12 * (year - first))
      const endDate = addDays(startDate, length)
      if (startDate <= to && endDate >= from) repeats.push({ ...event, id: event.id + SEPARATOR + year, startDate, endDate })
    }
    return repeats
  })
}

/** El evento guardado al que pertenece una repetición. */
export const originalOf = (event: CalendarEvent, events: CalendarEvent[]) =>
  event.yearly ? (events.find(({ id }) => id === event.id.split(SEPARATOR)[0]) ?? event) : event
