import { useState } from 'react'
import { dayShort, diffDays, yearOf } from '../dates.ts'
import { KIND_LIST, KINDS } from '../kinds.ts'
import type { DateKey, MediaItem, MediaKind } from '../types.ts'
import type { Data } from '../useData.ts'
import { Celebration, Domingo } from './Domingo.tsx'
import { MediaDialog } from './MediaDialog.tsx'
import { Poster } from './Poster.tsx'
import { Signature } from './Signature.tsx'

type Props = { data: Data; today: DateKey; onClose: () => void }

export function Shelf({ data, today, onClose }: Props) {
  const [year, setYear] = useState(yearOf(today))
  const [kind, setKind] = useState<MediaKind>('movie')
  const [dialog, setDialog] = useState<MediaItem | 'new' | null>(null)

  const [added, setAdded] = useState<MediaItem | null>(null)

  const ofYear = data.media.filter((item) => yearOf(item.finishedOn) === year)
  const items = ofYear
    .filter((item) => item.kind === kind)
    // Primero lo que viene, empezando por lo más cercano; después, lo último.
    .sort((a, b) => {
      const isNext = a.finishedOn > today
      if (isNext !== b.finishedOn > today) return isNext ? -1 : 1
      return isNext ? a.finishedOn.localeCompare(b.finishedOn) : b.finishedOn.localeCompare(a.finishedOn)
    })
  const count = (which: MediaKind) => ofYear.filter((item) => item.kind === which && item.finishedOn <= today).length
  const lastYear = Math.max(yearOf(today), ...data.media.map((item) => yearOf(item.finishedOn)))
  const words = KINDS[kind]
  const whenLabel = ({ finishedOn: date, startTime }: MediaItem) => {
    const days = diffDays(today, date)
    return days <= 0 ? dayShort(date) : `${dayShort(date)}${startTime ? `, ${startTime}` : ''} · ${days === 1 ? 'mañana' : `en\u00a0${days}\u00a0días`}`
  }

  const celebration = (item: MediaItem) => {
    const itemYear = yearOf(item.finishedOn)
    if (item.finishedOn > today) return `¡Nos vemos el ${dayShort(item.finishedOn).replace(' ', '\u00a0')}!`
    const total = data.media.filter(
      (other) => other.kind === item.kind && yearOf(other.finishedOn) === itemYear && other.finishedOn <= today,
    ).length
    if (total === 1) return `¡${KINDS[item.kind].first} de ${itemYear}!`
    return `¡${total} ${KINDS[item.kind].many} en ${itemYear}!`
  }

  return (
    <div className="shelf">
      <header>
        <button className="back" onClick={onClose}>← Calendario</button>
        <nav className="pager" aria-label="Año">
          <button onClick={() => setYear(year - 1)} aria-label="Año anterior">←</button>
          <b>{year}</b>
          <button onClick={() => setYear(year + 1)} disabled={year >= lastYear} aria-label="Año siguiente">→</button>
        </nav>
      </header>

      <div className="shelf-stats" role="group" aria-label="Qué ver">
        {KIND_LIST.map((which) => (
          <button key={which} aria-pressed={kind === which} onClick={() => setKind(which)}>
            <b>{count(which)}</b> {count(which) === 1 ? KINDS[which].doneOne : KINDS[which].doneMany}
          </button>
        ))}
      </div>

      <main className="posters">
        <button className="poster-add" onClick={() => setDialog('new')}>
          <span aria-hidden>+</span> Añadir {words.one}
        </button>
        {items.map((item) => (
          <button key={item.id} className={`poster-card ${item.finishedOn > today ? 'is-next' : ''}`} onClick={() => setDialog(item)}>
            <Poster item={item} />
            <strong>{item.title}</strong>
            {item.kind === 'concert' && item.creator && <em>{item.creator}</em>}
            <span>{whenLabel(item)}</span>
          </button>
        ))}
        {items.length === 0 && (
          <div className="shelf-empty">
            <Domingo />
            <p>
              {words.none} en {year}.
              {year === yearOf(today) && <> Domingo está listo para {words.ready}.</>}
            </p>
          </div>
        )}
      </main>

      <footer>
        <p>
          Imágenes de <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>,{' '}
          <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a> y{' '}
          <a href="https://www.deezer.com" target="_blank" rel="noreferrer">Deezer</a>. This product uses the TMDB
          API but is not endorsed or certified by TMDB.
        </p>
        <Signature />
      </footer>

      {dialog && (
        <MediaDialog
          item={dialog === 'new' ? null : dialog}
          kind={kind}
          // En un año pasado, hoy quedaría fuera de la estantería que estás viendo.
          defaultDate={year === yearOf(today) ? today : year > yearOf(today) ? `${year}-01-01` : `${year}-12-31`}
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
