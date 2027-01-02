/** Fecha civil, 'YYYY-MM-DD'. Se compara bien como texto. */
export type DateKey = string

export type Category = { id: string; name: string; color: string }

export type CalendarEvent = {
  id: string
  categoryId: string | null
  title: string
  notes: string
  startDate: DateKey
  /** Inclusiva. */
  endDate: DateKey
  /** 'HH:MM'. Las dos horas son null en los eventos de todo el día. */
  startTime: string | null
  endTime: string | null
  /** Se repite cada año desde startDate. */
  yearly: boolean
}

export type MediaKind = 'movie' | 'book' | 'concert'

export type MediaItem = {
  id: string
  kind: MediaKind
  title: string
  creator: string | null
  year: number | null
  posterUrl: string | null
  /** Un concierto puede estar por venir. */
  finishedOn: DateKey
  /** 'HH:MM', solo en conciertos y si se sabe. */
  startTime: string | null
  sourceId: string | null
  /** Como mucho cinco de cada tipo y año. */
  favorite: boolean
}

export type View = 'week' | 'month' | 'year'

/** Claves de la paleta; los tonos están en styles.css (--c-*). */
export const COLORS = ['coral', 'orange', 'yellow', 'lime', 'green', 'teal', 'sky', 'blue', 'violet', 'pink']
export const colorVar = (color: string | undefined) =>
  color && COLORS.includes(color) ? `var(--c-${color})` : 'var(--c-none)'
