import { yearOf } from '../dates.ts'
import { KIND_LIST, KINDS } from '../kinds.ts'
import type { DateKey, MediaItem } from '../types.ts'
import { Poster } from './Poster.tsx'

export function Badge({ media, today, onOpen }: { media: MediaItem[]; today: DateKey; onOpen: () => void }) {
  const year = yearOf(today)
  // Los conciertos por venir cuentan cuando pasan.
  const done = media
    .filter((item) => yearOf(item.finishedOn) === year && item.finishedOn <= today)
    .sort((a, b) => b.finishedOn.localeCompare(a.finishedOn))
  const hasConcerts = done.some((item) => item.kind === 'concert')
  return (
    <button className={`badge ${hasConcerts ? 'has-concerts' : ''}`} onClick={onOpen} title={`Tu estantería de ${year}`}>
      {KIND_LIST.map((kind) => {
        const items = done.filter((item) => item.kind === kind)
        const word = items.length === 1 ? KINDS[kind].one : KINDS[kind].many
        return (
          <span key={kind} className={`badge-part is-${kind}`}>
            {items.length > 0 && (
              <span className="badge-stack" aria-hidden>
                {items.slice(0, 3).reverse().map((item) => <Poster key={item.id} item={item} />)}
              </span>
            )}
            <b>{items.length}</b> <span className="badge-word">{word}</span>
          </span>
        )
      })}
    </button>
  )
}
