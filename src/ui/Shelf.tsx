import { useState } from 'react'
import { dayShort, yearOf } from '../dates.ts'
import type { DateKey, MediaItem, MediaKind } from '../types.ts'
import type { Data } from '../useData.ts'
import { Celebration, Domingo } from './Domingo.tsx'
import { MediaDialog } from './MediaDialog.tsx'
import { Poster } from './Poster.tsx'

type Props = { data: Data; today: DateKey; onClose: () => void }

export function Shelf({ data, today, onClose }: Props) {
  const [year, setYear] = useState(yearOf(today))
  const [kind, setKind] = useState<MediaKind>('movie')
  const [dialog, setDialog] = useState<MediaItem | 'new' | null>(null)

  const [added, setAdded] = useState<MediaItem | null>(null)

  const ofYear = data.media.filter((item) => yearOf(item.finishedOn) === year)
  const items = ofYear
    .filter((item) => item.kind === kind)
    .sort((a, b) => b.finishedOn.localeCompare(a.finishedOn))
  const count = (which: MediaKind) => ofYear.filter((item) => item.kind === which).length

  const celebration = (item: MediaItem) => {
    const itemYear = yearOf(item.finishedOn)
    const total = data.media.filter((other) => other.kind === item.kind && yearOf(other.finishedOn) === itemYear).length
    if (total === 1) return item.kind === 'movie' ? `¡Primera peli de ${itemYear}!` : `¡Primer libro de ${itemYear}!`
    return `¡${total} ${item.kind === 'movie' ? 'pelis' : 'libros'} en ${itemYear}!`
  }

  return (
    <div className="shelf">
      <header>
        <button className="back" onClick={onClose}>← Calendario</button>
        <nav className="pager" aria-label="Año">
          <button onClick={() => setYear(year - 1)} aria-label="Año anterior">←</button>
          <b>{year}</b>
          <button onClick={() => setYear(year + 1)} disabled={year >= yearOf(today)} aria-label="Año siguiente">→</button>
        </nav>
      </header>

      <div className="shelf-stats" role="group" aria-label="Qué ver">
        <button aria-pressed={kind === 'movie'} onClick={() => setKind('movie')}>
          <b>{count('movie')}</b> {count('movie') === 1 ? 'peli vista' : 'pelis vistas'}
        </button>
        <button aria-pressed={kind === 'book'} onClick={() => setKind('book')}>
          <b>{count('book')}</b> {count('book') === 1 ? 'libro leído' : 'libros leídos'}
        </button>
      </div>

      <main className="posters">
        <button className="poster-add" onClick={() => setDialog('new')}>
          <span aria-hidden>+</span> Añadir {kind === 'movie' ? 'peli' : 'libro'}
        </button>
        {items.map((item) => (
          <button key={item.id} className="poster-card" onClick={() => setDialog(item)}>
            <Poster item={item} />
            <strong>{item.title}</strong>
            <span>{dayShort(item.finishedOn)}</span>
          </button>
        ))}
        {items.length === 0 && (
          <div className="shelf-empty">
            <Domingo />
            <p>
              {kind === 'movie' ? 'Ninguna peli' : 'Ningún libro'} en {year}.
              {year === yearOf(today) && <> Domingo está listo para {kind === 'movie' ? 'la primera' : 'el primero'}.</>}
            </p>
          </div>
        )}
      </main>

      <footer>
        Pósters de <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a> y{' '}
        <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>. This product uses the TMDB
        API but is not endorsed or certified by TMDB.
      </footer>

      {dialog && (
        <MediaDialog
          item={dialog === 'new' ? null : dialog}
          kind={kind}
          // En un año pasado, hoy quedaría fuera de la estantería que estás viendo.
          defaultDate={year === yearOf(today) ? today : `${year}-12-31`}
          today={today}
          data={data}
          onAdded={setAdded}
          onClose={() => setDialog(null)}
        />
      )}
      {added && <Celebration key={added.id} text={celebration(added)} onDone={() => setAdded(null)} />}
    </div>
  )
}
