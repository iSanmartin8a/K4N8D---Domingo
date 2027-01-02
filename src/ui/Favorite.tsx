import { useState } from 'react'
import { yearOf } from '../dates.ts'
import { KINDS } from '../kinds.ts'
import { favoritesOf, MAX_FAVORITES } from '../shelf.ts'
import type { MediaItem } from '../types.ts'
import type { Data } from '../useData.ts'
import { CloseButton, Dialog, useSubmit } from './Dialog.tsx'
import { Poster } from './Poster.tsx'

type Props = { item: MediaItem; data: Data; withLabel?: boolean }

/** Estrella que guarda al momento. Si su año ya tiene cinco, pregunta cuál dejar. */
export function FavoriteButton({ item, data, withLabel = false }: Props) {
  const [choosing, setChoosing] = useState(false)
  const { busy, error, run } = useSubmit(() => setChoosing(false))
  const words = KINDS[item.kind]
  const year = yearOf(item.finishedOn)
  const favorites = favoritesOf(data.media, item.kind, year)
  const isFavorite = favorites.some(({ id }) => id === item.id)
  const label = isFavorite ? `Quitar de ${words.favorite}s` : `Marcar como ${words.favorite}`

  return (
    <>
      <button
        type="button"
        className={`star ${withLabel ? 'has-label' : ''}`}
        aria-pressed={isFavorite}
        aria-label={withLabel ? undefined : `${label}: ${item.title}`}
        title={label}
        disabled={busy}
        onClick={() => {
          if (!isFavorite && favorites.length >= MAX_FAVORITES) setChoosing(true)
          else void run(() => data.setFavorite(item.id, !isFavorite))
        }}
      >
        <svg viewBox="0 0 20 20" width="18" height="18" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
          <path d="M10 2.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L2.2 7.9l5.4-.8z" />
        </svg>
        {withLabel && <span>{words.favorite[0].toUpperCase() + words.favorite.slice(1)}</span>}
      </button>
      {error && !choosing && <p className="error star-error" role="alert">No se ha podido guardar.</p>}
      {choosing && (
        <Dialog label={`Cambiar ${words.favorite}`} className="swap" onClose={() => setChoosing(false)}>
          <header>
            <h2>Ya tienes {favorites.length} {words.many} {words.favorite}s de {year}</h2>
            <CloseButton onClose={() => setChoosing(false)} />
          </header>
          <p>¿Cuál quitas para poner «{item.title}»?</p>
          <div className="swap-options">
            {favorites.map((old) => (
              <button
                key={old.id}
                type="button"
                className="poster-card"
                disabled={busy}
                aria-label={`Quitar ${old.title}`}
                onClick={() => run(() => data.setFavorite(item.id, true, old.id))}
              >
                <Poster item={old} />
                <strong>{old.title}</strong>
              </button>
            ))}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </Dialog>
      )}
    </>
  )
}
