import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, addMonths, daysBetween, daysInMonth, lifeWeeks, monthWeeks, shiftDays, startOfWeek, weekdayOf } from '../src/dates.ts'
import { eventsByDay, layoutBars, layoutDay } from '../src/layout.ts'
import { weekDays } from '../src/dates.ts'
import type { CalendarEvent } from '../src/types.ts'

const event = (id: string, startDate: string, endDate = startDate, startTime: string | null = null, endTime: string | null = null): CalendarEvent =>
  ({ id, title: id, notes: '', categoryId: null, yearly: false, startDate, endDate, startTime, endTime })

test('la semana empieza en lunes y cruza el año', () => {
  assert.equal(weekdayOf('2027-01-01'), 4) // viernes
  assert.equal(startOfWeek('2027-01-01'), '2026-12-28')
  assert.equal(startOfWeek('2027-01-03'), '2026-12-28')
})

test('las semanas de vida van de cumpleaños a cumpleaños', () => {
  assert.equal(lifeWeeks('2000-06-15', '2000-06-21'), 0)
  assert.equal(lifeWeeks('2000-06-15', '2000-06-22'), 1)
  assert.equal(lifeWeeks('2000-06-15', '2001-06-14'), 51) // el día suelto no abre una semana 53
  assert.equal(lifeWeeks('2000-06-15', '2001-06-15'), 52)
  assert.equal(lifeWeeks('2000-02-29', '2027-02-28'), 27 * 52)
  assert.equal(lifeWeeks('2027-01-02', '2027-01-01'), 0)
})

test('sumar meses no desborda', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28')
  assert.equal(addMonths('2028-02-29', -12), '2027-02-28')
  assert.equal(addMonths('2027-01-15', -1), '2026-12-15')
  assert.equal(daysInMonth(2028, 2), 29)
})

test('los cambios de hora no saltan días', () => {
  assert.equal(addDays('2027-03-27', 1), '2027-03-28')
  assert.equal(addDays('2027-03-28', 1), '2027-03-29')
  assert.equal(addDays('2027-10-31', 1), '2027-11-01')
})

test('el mes se cubre con semanas completas', () => {
  assert.equal(monthWeeks('2027-02-10').length, 4) // febrero de 2027 encaja justo
  const january = monthWeeks('2027-01-10')
  assert.equal(january.length, 5)
  assert.equal(january[0][0], '2026-12-28')
  assert.equal(january[4][6], '2027-01-31')
})

test('los eventos que coinciden van a carriles distintos', () => {
  const bars = layoutBars(
    [event('suelto', '2027-01-06'), event('viaje', '2027-01-05', '2027-01-20'), event('lunes', '2027-01-04')],
    weekDays('2027-01-04'),
  )
  const get = (id: string) => bars.find((bar) => bar.event.id === id)!
  assert.equal(get('lunes').lane, 0)
  assert.deepEqual([get('viaje').lane, get('viaje').from, get('viaje').to, get('viaje').continuesAfter], [0, 1, 6, true])
  assert.equal(get('suelto').lane, 1)
})

test('los rangos valen en los dos sentidos y los días salteados conservan su día de la semana', () => {
  assert.deepEqual(daysBetween('2027-02-01', '2027-01-30'), ['2027-01-30', '2027-01-31', '2027-02-01'])
  assert.deepEqual(shiftDays(['2027-01-30', '2027-01-31'], 1), ['2027-02-01', '2027-02-02'])
  const saturdays = ['2027-01-02', '2027-01-09', '2027-01-30']
  assert.deepEqual(shiftDays(saturdays, 1), ['2027-02-06', '2027-02-13', '2027-03-06'])
  assert.deepEqual(shiftDays(shiftDays(saturdays, 1), -1), saturdays)
})

test('con días salteados, un evento solo ocupa los que toca', () => {
  const saturdays = ['2027-01-02', '2027-01-09', '2027-01-16']
  const bars = layoutBars([event('entre semana', '2027-01-05', '2027-01-07'), event('viaje', '2027-01-08', '2027-01-20')], saturdays)
  assert.deepEqual(bars.map((b) => [b.event.id, b.from, b.to, b.continuesBefore]), [['viaje', 1, 2, true]])
})

test('los solapes de hora se reparten en columnas solo en su grupo', () => {
  const blocks = layoutDay(
    [
      event('a', '2027-01-04', '2027-01-04', '09:00', '11:00'),
      event('b', '2027-01-04', '2027-01-04', '10:00', '12:00'),
      event('c', '2027-01-04', '2027-01-04', '11:00', '12:00'),
      event('d', '2027-01-04', '2027-01-04', '12:00', '13:00'),
    ],
    '2027-01-04',
  )
  assert.deepEqual(blocks.map((b) => [b.event.id, b.column, b.columns]), [
    ['a', 0, 2], ['b', 1, 2], ['c', 0, 2], ['d', 0, 1],
  ])
})

test('un evento nocturno se parte en dos días', () => {
  const party = event('fiesta', '2027-01-04', '2027-01-05', '23:00', '02:00')
  assert.deepEqual(layoutDay([party], '2027-01-04').map((b) => [b.start, b.end]), [[1380, 1440]])
  assert.deepEqual(layoutDay([party], '2027-01-05').map((b) => [b.start, b.end]), [[0, 120]])
  const midnight = event('cena', '2027-01-04', '2027-01-05', '22:00', '00:00')
  assert.equal(layoutDay([midnight], '2027-01-05').length, 0)
})

test('eventsByDay recorta al rango pedido', () => {
  const map = eventsByDay([event('viaje', '2026-12-30', '2027-01-02')], '2027-01-01', '2027-12-31')
  assert.deepEqual([...map.keys()], ['2027-01-01', '2027-01-02'])
})
