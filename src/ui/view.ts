import type { CSSProperties } from 'react'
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
