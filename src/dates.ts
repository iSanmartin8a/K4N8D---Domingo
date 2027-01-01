import type { DateKey, View } from './types.ts'

// Las cuentas se hacen en UTC para que los cambios de hora no muevan ningún día.
const DAY = 86_400_000
const toDate = (key: DateKey) => new Date(`${key}T00:00:00Z`)
const toKey = (date: Date): DateKey => date.toISOString().slice(0, 10)
const pad = (n: number) => String(n).padStart(2, '0')

export const makeKey = (year: number, month: number, day: number): DateKey =>
  toKey(new Date(Date.UTC(year, month - 1, day)))

export const localKey = (date = new Date()): DateKey =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const yearOf = (key: DateKey) => Number(key.slice(0, 4))
export const monthOf = (key: DateKey) => Number(key.slice(5, 7))
export const dayOf = (key: DateKey) => Number(key.slice(8, 10))

export const addDays = (key: DateKey, days: number) => toKey(new Date(toDate(key).getTime() + days * DAY))
export const diffDays = (from: DateKey, to: DateKey) => (toDate(to).getTime() - toDate(from).getTime()) / DAY
export const daysInMonth = (year: number, month: number) => dayOf(makeKey(year, month + 1, 0))

/** 0 = lunes … 6 = domingo. */
export const weekdayOf = (key: DateKey) => (toDate(key).getUTCDay() + 6) % 7
export const startOfWeek = (key: DateKey) => addDays(key, -weekdayOf(key))

/** Suma meses sin desbordar: 31 ene + 1 mes = 28 feb. */
export function addMonths(key: DateKey, months: number) {
  const first = makeKey(yearOf(key), monthOf(key) + months, 1)
  return addDays(first, Math.min(dayOf(key), daysInMonth(yearOf(first), monthOf(first))) - 1)
}

export const YEAR_WEEKS = 52
export const LIFE_YEARS = 100

/**
 * Semanas completas vividas, a 52 por año. Cada año empieza en el cumpleaños: el día
 * o dos que sobran se quedan en la última semana, para que las filas no se descuadren.
 */
export function lifeWeeks(birth: DateKey, today: DateKey) {
  if (today < birth) return 0
  let age = yearOf(today) - yearOf(birth)
  if (addMonths(birth, 12 * age) > today) age--
  const week = Math.floor(diffDays(addMonths(birth, 12 * age), today) / 7)
  return age * YEAR_WEEKS + Math.min(week, YEAR_WEEKS - 1)
}

export const weekDays = (key: DateKey) =>
  Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(key), i))

/** Semanas completas que cubren el mes. */
export function monthWeeks(key: DateKey) {
  const first = makeKey(yearOf(key), monthOf(key), 1)
  const last = makeKey(yearOf(key), monthOf(key) + 1, 0)
  const weeks: DateKey[][] = []
  for (let day = startOfWeek(first); day <= last; day = addDays(day, 7)) weeks.push(weekDays(day))
  return weeks
}

/** Días entre dos fechas, ambas incluidas y en cualquier orden. */
export function daysBetween(a: DateKey, b: DateKey) {
  const from = a < b ? a : b
  return Array.from({ length: Math.abs(diffDays(a, b)) + 1 }, (_, i) => addDays(from, i))
}

/**
 * Mueve un grupo de días al hueco siguiente o anterior. Si están salteados avanza
 * semanas enteras, para que los sábados sigan siendo sábados.
 */
export function shiftDays(days: DateKey[], step: number) {
  const span = diffDays(days[0], days[days.length - 1]) + 1
  const size = span === days.length ? span : Math.ceil(span / 7) * 7
  return days.map((day) => addDays(day, size * step))
}

export const shift = (key: DateKey, view: View, step: number) =>
  view === 'week' ? addDays(key, 7 * step) : addMonths(key, view === 'month' ? step : 12 * step)

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
export const toTime = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' })
  return (key: DateKey) => formatter.format(toDate(key))
}
export const monthName = format({ month: 'long' })
export const monthShort = format({ month: 'short' })
export const weekdayShort = format({ weekday: 'short' })
export const dayLong = format({ weekday: 'long', day: 'numeric', month: 'long' })
export const dayShort = format({ day: 'numeric', month: 'short' })
