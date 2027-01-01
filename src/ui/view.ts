import type { CSSProperties } from 'react'
import { isConcert } from '../concerts.ts'
import type { NewEvent, OpenDay } from '../App.tsx'
import { colorVar, type CalendarEvent, type Category, type DateKey } from '../types.ts'

export type ViewProps = {
  cursor: DateKey
  today: DateKey
  events: CalendarEvent[]
  categories: Category[]
  onOpen: OpenDay
  onNew: NewEvent
  onEdit: (event: CalendarEvent) => void
}

export const colorOf = (event: CalendarEvent, categories: Category[]) =>
  colorVar(categories.find(({ id }) => id === event.categoryId)?.color)

export const colorStyle = (event: CalendarEvent, categories: Category[]) =>
  ({ '--c': colorOf(event, categories) }) as CSSProperties

/** De un concierto se sabe cuándo empieza y dónde, no cuándo acaba. */
export const timeLabel = (event: CalendarEvent, start = event.startTime) => {
  if (isConcert(event)) return [start, event.notes].filter(Boolean).join(' · ') || 'Concierto'
  return start ? `${start} – ${event.endTime}` : event.yearly ? 'Cada año' : 'Todo el día'
}
