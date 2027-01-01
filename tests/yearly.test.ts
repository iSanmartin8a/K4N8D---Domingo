import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from '../src/types.ts'
import { expandYearly, originalOf } from '../src/yearly.ts'

const event = (changes: Partial<CalendarEvent>): CalendarEvent => ({
  id: 'a', categoryId: null, title: 'Cumple', notes: '', startDate: '2027-03-10', endDate: '2027-03-10',
  startTime: null, endTime: null, yearly: true, ...changes,
})
const starts = (events: CalendarEvent[]) => events.map(({ startDate }) => startDate)

test('un evento anual sale cada año desde el primero', () => {
  const birthday = event({})
  assert.deepEqual(starts(expandYearly([birthday], '2025-12-01', '2027-01-31')), [])
  assert.deepEqual(starts(expandYearly([birthday], '2026-12-01', '2029-12-31')), ['2027-03-10', '2028-03-10', '2029-03-10'])
  const repeats = expandYearly([birthday], '2026-12-01', '2029-12-31')
  assert.equal(new Set(repeats.map(({ id }) => id)).size, 3)
  assert.equal(originalOf(repeats[2], [birthday]), birthday)
})

test('los eventos normales no cambian', () => {
  const normal = event({ yearly: false })
  assert.deepEqual(expandYearly([normal], '2030-01-01', '2030-12-31'), [normal])
  assert.equal(originalOf(normal, []), normal)
})

test('el 29 de febrero pasa al 28 y vuelve en bisiesto', () => {
  const leap = event({ startDate: '2028-02-29', endDate: '2028-02-29' })
  assert.deepEqual(starts(expandYearly([leap], '2028-01-01', '2032-12-31')),
    ['2028-02-29', '2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29'])
})

test('uno que cruza el fin de año se ve a los dos lados', () => {
  const trip = event({ startDate: '2027-12-30', endDate: '2028-01-02' })
  const [only, ...rest] = expandYearly([trip], '2029-01-01', '2029-01-31')
  assert.equal(rest.length, 0)
  assert.deepEqual([only.startDate, only.endDate], ['2028-12-30', '2029-01-02'])
})
