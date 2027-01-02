import assert from 'node:assert/strict'
import { test } from 'node:test'
import { concertEvents, concertOf } from '../src/concerts.ts'
import { eventsByDay, layoutDay } from '../src/layout.ts'
import type { MediaItem } from '../src/types.ts'

const item = (changes: Partial<MediaItem>): MediaItem => ({
  id: 'a', kind: 'concert', title: 'Banda', creator: 'Sala', year: null, posterUrl: null, sourceId: null,
  finishedOn: '2027-03-20', startTime: null, favorite: false, ...changes,
})

test('solo los conciertos salen como eventos, y se llega a su ficha', () => {
  const media = [item({}), item({ id: 'b', kind: 'movie' })]
  const events = concertEvents(media)
  assert.equal(events.length, 1)
  assert.equal(events[0].startTime, null)
  assert.equal(concertOf(events[0], media), media[0])
  assert.equal(concertOf({ ...events[0], id: 'a' }, media), undefined)
})

test('un concierto de última hora se ve ese día y no el siguiente', () => {
  for (const startTime of ['21:30', '22:00', '23:30', '23:59']) {
    const events = concertEvents([item({ startTime })])
    assert.equal(layoutDay(events, '2027-03-20').length, 1, startTime)
    assert.deepEqual([...eventsByDay(events, '2027-03-01', '2027-03-31').keys()], ['2027-03-20'])
  }
})
