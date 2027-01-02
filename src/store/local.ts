import { localPrefix } from './demo.ts'
import type { Store } from './index.ts'

// Modo local: todo en localStorage, para usar o probar la app sin cuentas.
// El prefijo «almanaque:» es el primer nombre de la app: cambiarlo perdería lo guardado.
type Row = { id: string }
const read = <T extends Row>(table: string): T[] =>
  JSON.parse(localStorage.getItem(localPrefix + table) ?? '[]')
const write = (table: string, rows: Row[]) => localStorage.setItem(localPrefix + table, JSON.stringify(rows))

const save = async (table: string, row: Row) => {
  const rows = read(table)
  const index = rows.findIndex(({ id }) => id === row.id)
  if (index === -1) rows.push(row)
  else rows[index] = row
  write(table, rows)
}
const remove = async (table: string, id: string) => write(table, read(table).filter((row) => row.id !== id))

export const localStore: Store = {
  listCategories: async () => read('categories'),
  saveCategory: (category) => save('categories', category),
  deleteCategory: async (id) => {
    const events = read<Row & { categoryId: string | null }>('events')
    write('events', events.map((event) => (event.categoryId === id ? { ...event, categoryId: null } : event)))
    await remove('categories', id)
  },
  listEvents: async (from, to) =>
    read<Awaited<ReturnType<Store['listEvents']>>[number]>('events').filter(
      (event) => event.startDate <= to && (event.yearly || event.endDate >= from),
    ),
  saveEvent: (event) => save('events', event),
  deleteEvent: (id) => remove('events', id),
  listMedia: async () => read('media'),
  saveMedia: async (items) => {
    for (const item of items) await save('media', item)
  },
  deleteMedia: (id) => remove('media', id),
  uploadPoster: (image) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(image)
    }),
  deletePoster: async () => {},
}
