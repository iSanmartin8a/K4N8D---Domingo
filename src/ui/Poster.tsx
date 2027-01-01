import { useState } from 'react'
import type { MediaItem } from '../types.ts'

type Props = { item: Pick<MediaItem, 'title' | 'creator' | 'posterUrl' | 'kind'> }

/** Póster, o una portada tipográfica si no hay imagen o no carga. */
export function Poster({ item }: Props) {
  const [broken, setBroken] = useState<string | null>(null)
  return (
    <span className={`poster is-${item.kind}`} title={item.title}>
      {item.posterUrl && broken !== item.posterUrl ? (
        <img src={item.posterUrl} alt="" loading="lazy" onError={() => setBroken(item.posterUrl)} />
      ) : (
        <span className="poster-text">
          <b>{item.title}</b>
          {item.creator && <span>{item.creator}</span>}
        </span>
      )}
    </span>
  )
}
