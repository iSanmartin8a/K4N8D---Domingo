import { addDays, diffDays, toMinutes } from './dates.ts'
import type { CalendarEvent, DateKey } from './types.ts'

export type Bar = {
  event: CalendarEvent
  lane: number
  /** Columnas dentro de la fila, ambas inclusivas. */
  from: number
  to: number
  continuesBefore: boolean
  continuesAfter: boolean
}

const length = (event: CalendarEvent) => diffDays(event.startDate, event.endDate)

/** Coloca los eventos en carriles para que ninguno se solape. Los días van en orden y pueden ir salteados. */
export function layoutBars(events: CalendarEvent[], days: DateKey[]): Bar[] {
  const lanes: number[] = []
  return events
    .filter((event) => days.some((day) => event.startDate <= day && event.endDate >= day))
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        length(b) - length(a) ||
        (a.startTime ?? '').localeCompare(b.startTime ?? '') ||
        a.title.localeCompare(b.title),
    )
    .map((event) => {
      const from = days.findIndex((day) => day >= event.startDate)
      const to = days.findLastIndex((day) => day <= event.endDate)
      let lane = lanes.findIndex((end) => end < from)
      if (lane === -1) lane = lanes.length
      lanes[lane] = to
      return {
        event,
        lane,
        from,
        to,
        continuesBefore: event.startDate < days[from],
        continuesAfter: event.endDate > days[to],
      }
    })
}

export type Block = { event: CalendarEvent; start: number; end: number; column: number; columns: number }

/** Coloca los eventos con hora de un día en columnas, en minutos desde las 00:00. */
export function layoutDay(events: CalendarEvent[], day: DateKey): Block[] {
  const blocks = events
    .filter((event) => event.startTime && event.startDate <= day && event.endDate >= day)
    .map((event) => ({
      event,
      start: event.startDate < day ? 0 : toMinutes(event.startTime!),
      end: event.endDate > day ? 1440 : toMinutes(event.endTime!),
      column: 0,
      columns: 1,
    }))
    // Termina justo a medianoche: no ocupa nada del día siguiente.
    .filter((block) => block.end > block.start)
    .sort((a, b) => a.start - b.start || b.end - a.end)

  let group: Block[] = []
  let groupEnd = -1
  let columns: number[] = []
  const close = () => group.forEach((block) => (block.columns = columns.length))
  for (const block of blocks) {
    if (block.start >= groupEnd) {
      close()
      group = []
      columns = []
    }
    let column = columns.findIndex((end) => end <= block.start)
    if (column === -1) column = columns.length
    columns[column] = block.end
    block.column = column
    group.push(block)
    groupEnd = Math.max(...columns)
  }
  close()
  return blocks
}

export function eventsByDay(events: CalendarEvent[], from: DateKey, to: DateKey) {
  const map = new Map<DateKey, CalendarEvent[]>()
  for (const event of events) {
    const end = event.endDate < to ? event.endDate : to
    for (let day = event.startDate > from ? event.startDate : from; day <= end; day = addDays(day, 1)) {
      const list = map.get(day)
      if (list) list.push(event)
      else map.set(day, [event])
    }
  }
  return map
}
