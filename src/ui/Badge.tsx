import { yearOf } from '../dates.ts'
import type { MediaItem, MediaKind } from '../types.ts'
import { Poster } from './Poster.tsx'

const KINDS: { kind: MediaKind; one: string; many: string }[] = [
  { kind: 'movie', one: 'peli', many: 'pelis' },
  { kind: 'book', one: 'libro', many: 'libros' },
]

export function Badge({ media, year, onOpen }: { media: MediaItem[]; year: number; onOpen: () => void }) {
  const ofYear = media
    .filter((item) => yearOf(item.finishedOn) === year)
    .sort((a, b) => b.finishedOn.localeCompare(a.finishedOn))
  return (
    <button className="badge" onClick={onOpen} title={`Tu estantería de ${year}`}>
      {KINDS.map(({ kind, one, many }) => {
        const items = ofYear.filter((item) => item.kind === kind)
        return (
          <span key={kind} className="badge-part">
            {items.length > 0 && (
              <span className="badge-stack" aria-hidden>
                {items.slice(0, 3).reverse().map((item) => <Poster key={item.id} item={item} />)}
              </span>
            )}
            <b>{items.length}</b> {items.length === 1 ? one : many}
          </span>
        )
      })}
    </button>
  )
}
