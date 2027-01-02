import assert from 'node:assert/strict'
import { test } from 'node:test'
import { favoritesOf, keepsFavorite, shelfItems } from '../src/shelf.ts'
import type { MediaItem } from '../src/types.ts'

const item = (id: string, finishedOn: string, changes: Partial<MediaItem> = {}): MediaItem => ({
  id, kind: 'concert', title: id, creator: null, year: null, posterUrl: null, sourceId: null,
  finishedOn, startTime: null, favorite: false, ...changes,
})
const ids = (items: MediaItem[]) => items.map(({ id }) => id)

test('las favoritas van primero, solo en su año', () => {
  const media = [
    item('pasado', '2027-01-05'), item('lejano', '2027-09-01'), item('cercano', '2027-03-01'),
    item('favorito', '2027-01-02', { favorite: true }), item('antiguo', '2025-06-01', { favorite: true }),
    item('otro año', '2025-07-01'), item('peli', '2027-01-03', { kind: 'movie', favorite: true }),
  ]
  assert.deepEqual(ids(shelfItems(media, 'concert', 2027, '2027-02-01')), ['favorito', 'cercano', 'lejano', 'pasado'])
  assert.deepEqual(ids(shelfItems(media, 'concert', 2025, '2027-02-01')), ['antiguo', 'otro año'])
  assert.deepEqual(ids(favoritesOf(media, 'concert', 2027)), ['favorito'])
})

test('al cambiar de año, la estrella se queda solo si hay sitio', () => {
  const star = item('a', '2026-01-01', { favorite: true })
  const full = Array.from({ length: 5 }, (_, i) => item(`f${i}`, '2027-01-01', { favorite: true }))
  const moved = { ...star, finishedOn: '2027-02-01' }
  assert.equal(keepsFavorite(moved, [star, ...full]), false)
  assert.equal(keepsFavorite(moved, [star, ...full.slice(1)]), true)
  assert.equal(keepsFavorite({ ...full[0], finishedOn: '2027-05-01' }, full), true)
  assert.equal(keepsFavorite({ ...moved, favorite: true }, [{ ...star, favorite: false }]), false)
})
