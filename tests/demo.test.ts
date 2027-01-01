import assert from 'node:assert/strict'
import { test } from 'node:test'

const storage = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (key: string) => storage.get(key) ?? null } })
const { samples } = await import('../src/store/demo.ts')

test('los ejemplos de la demo son coherentes cualquier día del año', () => {
  for (const today of ['2027-01-01', '2027-06-15', '2028-02-29', '2027-12-31']) {
    const { categories, events, media } = samples(today)
    const ids = new Set(categories.map(({ id }) => id))
    assert.ok(events.every((event) => ids.has(event.categoryId!) && event.startDate <= event.endDate))
    // Solo los conciertos pueden estar por venir.
    assert.ok(media.every((item) => item.finishedOn <= today || item.kind === 'concert'))
    assert.ok(media.filter((item) => item.finishedOn.startsWith(today.slice(0, 4))).length >= 3)
  }
})
