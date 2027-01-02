import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shelfItems } from '../src/shelf.ts'
import type { MediaItem } from '../src/types.ts'

const item = (id: string, finishedOn: string, changes: Partial<MediaItem> = {}): MediaItem => ({
  id, kind: 'concert', title: id, creator: null, year: null, posterUrl: null, sourceId: null,
  finishedOn, startTime: null, favorite: false, ...changes,
})
const ids = (items: MediaItem[]) => items.map(({ id }) => id)

test('las favoritas van primero, también las de otros años, y sin repetirse', () => {
  const media = [
    item('pasado', '2027-01-05'), item('lejano', '2027-09-01'), item('cercano', '2027-03-01'),
    item('favorito', '2027-01-02', { favorite: true }), item('antiguo', '2025-06-01', { favorite: true }),
    item('otro año', '2025-07-01'), item('peli', '2027-01-03', { kind: 'movie', favorite: true }),
  ]
  assert.deepEqual(ids(shelfItems(media, 'concert', 2027, '2027-02-01')), ['favorito', 'antiguo', 'cercano', 'lejano', 'pasado'])
  assert.deepEqual(ids(shelfItems(media, 'movie', 2027, '2027-02-01')), ['peli'])
})
