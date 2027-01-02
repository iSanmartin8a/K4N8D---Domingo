import { addDays, localKey, startOfWeek, yearOf } from '../dates.ts'
import type { CalendarEvent, Category, MediaItem } from '../types.ts'

// Probar sin cuenta: el modo local con datos de ejemplo, en su propio rincón de
// localStorage. Entrar y salir recarga la página, así el resto no se entera.
const FLAG = 'almanaque:demo'
const DATA = 'almanaque:demo:'
const BIRTHDATE = 'almanaque:ui:demo:birthdate'

export const isDemo = localStorage.getItem(FLAG) === '1'
export const localPrefix = isDemo ? DATA : 'almanaque:'

const clear = () => {
  for (const key of Object.keys(localStorage)) if (key === FLAG || key === BIRTHDATE || key.startsWith(DATA)) localStorage.removeItem(key)
}

export function startDemo() {
  clear()
  for (const [table, rows] of Object.entries(samples(localKey()))) localStorage.setItem(DATA + table, JSON.stringify(rows))
  localStorage.setItem(FLAG, '1')
  location.reload()
}
export function endDemo() {
  clear()
  location.reload()
}

/** Ejemplos alrededor de hoy, para que la demo nunca se quede vieja. */
export function samples(today: string) {
  const categories: Category[] = [
    { id: 'trabajo', name: 'Trabajo', color: 'blue' },
    { id: 'amigos', name: 'Amigos', color: 'orange' },
    { id: 'deporte', name: 'Deporte', color: 'lime' },
    { id: 'viajes', name: 'Viajes', color: 'pink' },
    { id: 'cumples', name: 'Cumpleaños', color: 'yellow' },
  ]
  const monday = startOfWeek(today)
  const events: CalendarEvent[] = []
  const add = (categoryId: string, title: string, from: number, days = 1, startTime: string | null = null, endTime: string | null = null) =>
    events.push({
      id: `demo-${events.length}`, categoryId, title, notes: '', startTime, endTime, yearly: categoryId === 'cumples',
      startDate: addDays(monday, from), endDate: addDays(monday, from + days - 1),
    })
  for (let week = -8; week <= 16; week++) {
    add('deporte', 'Correr', week * 7 + 1, 1, '19:00', '20:00')
    if (week % 2 === 0) add('trabajo', 'Reunión de equipo', week * 7 + 3, 1, '10:00', '11:00')
    if (week % 3 === 0) add('amigos', 'Cena', week * 7 + 4, 1, '21:00', '23:00')
  }
  add('trabajo', 'Entrega', 2)
  add('viajes', 'Escapada a la nieve', 11, 3)
  add('cumples', 'Cumple de Lucía', 15)
  add('viajes', 'Lisboa', 38, 5)
  add('cumples', 'Cumple de Marcos', 73)
  add('viajes', 'Vacaciones', 130, 14)

  const tmdb = (path: string) => `https://image.tmdb.org/t/p/w500/${path}.jpg`
  const cover = (id: number) => `https://covers.openlibrary.org/b/id/${id}-L.jpg`
  const media = ([
    ['movie', 'El viaje de Chihiro', null, 2001, tmdb('2RcxjDykOssx4SfqshewyI9vfSl'), 0],
    ['book', 'Momo', 'Michael Ende', 1973, cover(12498596), 2],
    ['movie', 'Amélie', null, 2001, tmdb('mYvUib00miJWxWkiXhy3QnrCj96'), 5],
    ['movie', 'Parásitos', null, 2019, tmdb('4N55tgxDW0RRATyrZHbx0q9HUKv'), 12],
    ['book', 'El Principito', 'Antoine de Saint-Exupéry', 1943, cover(15108349), 20],
    ['movie', 'Alien', null, 1979, tmdb('pZ9cAe5FxexJjpCaeiETbXzz3Fs'), 27],
    ['concert', 'Viva Suecia', 'La Riviera, Madrid', null, 'https://cdn-images.dzcdn.net/images/artist/e4869aee9cb61b009020748a563a3467/500x500-000000-80-0-0.jpg', 9],
    ['concert', 'ROSALÍA', 'Palau Sant Jordi, Barcelona', null, 'https://cdn-images.dzcdn.net/images/artist/96636156440182f1e7db3f77d39e6545/500x500-000000-80-0-0.jpg', -18],
  ] as const).map(([kind, title, creator, year, posterUrl, ago], i): MediaItem => {
    const date = addDays(today, -ago)
    // En enero, lo más reciente se queda en este año para que la insignia no salga vacía.
    const finishedOn = (i < 3 || kind === 'concert') && yearOf(date) < yearOf(today) ? `${yearOf(today)}-01-01` : date
    return { id: `demo-m${i}`, kind, title, creator, year, posterUrl, finishedOn, startTime: kind === 'concert' ? '21:00' : null, sourceId: null, favorite: i === 0 || i === 1 || i === 6 }
  })
  return { categories, events, media }
}
