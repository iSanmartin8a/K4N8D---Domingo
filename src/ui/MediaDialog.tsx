import { useEffect, useRef, useState } from 'react'
import { addDays, dayShort, yearOf } from '../dates.ts'
import { KINDS } from '../kinds.ts'
import { keepsFavorite } from '../shelf.ts'
import { DemoError, MissingTokenError, search, type SearchResult } from '../search.ts'
import type { DateKey, MediaItem, MediaKind } from '../types.ts'
import type { Data } from '../useData.ts'
import { CloseButton, DeleteButton, Dialog, useSubmit } from './Dialog.tsx'
import { Domingo } from './Domingo.tsx'
import { FavoriteButton } from './Favorite.tsx'
import { Poster } from './Poster.tsx'

type Props = {
  item: MediaItem | null
  kind: MediaKind
  defaultDate: DateKey
  today: DateKey
  data: Data
  /** Solo al añadir, no al editar. */
  onAdded: (item: MediaItem) => void
  onClose: () => void
}

export function MediaDialog({ item, kind, defaultDate, today, data, onAdded, onClose }: Props) {
  const [draft, setDraft] = useState<MediaItem | null>(item)
  const [query, setQuery] = useState('')
  const start = (from: Omit<SearchResult, 'sourceId'> & { sourceId: string | null }) =>
    setDraft({ ...from, id: crypto.randomUUID(), kind, finishedOn: defaultDate, startTime: null, favorite: false })

  const noun = KINDS[kind].one
  return (
    <Dialog label={item ? `Editar ${noun}` : `Añadir ${noun}`} className="wide sheet" onClose={onClose}>
      {draft ? (
        <Details
          draft={draft}
          setDraft={setDraft}
          original={item}
          today={today}
          data={data}
          onAdded={onAdded}
          onBack={() => setDraft(null)}
          onClose={onClose}
        />
      ) : (
        <Search kind={kind} query={query} setQuery={setQuery} onPick={start} onClose={onClose} />
      )}
    </Dialog>
  )
}

type SearchProps = {
  kind: MediaKind
  query: string
  setQuery: (query: string) => void
  onClose: () => void
  onPick: (result: Omit<SearchResult, 'sourceId'> & { sourceId: string | null }) => void
}

function Search({ kind, query, setQuery, onPick, onClose }: SearchProps) {
  const [results, setResults] = useState<SearchResult[] | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'no-token' | 'demo'>('idle')
  const text = query.trim()

  useEffect(() => {
    if (text.length < 2) {
      setResults(null)
      setStatus('idle')
      return
    }
    const controller = new AbortController()
    setStatus('loading')
    const timer = setTimeout(async () => {
      try {
        const found = await search(kind, text, controller.signal)
        setResults(found)
        setStatus('idle')
      } catch (error) {
        if (controller.signal.aborted) return
        if (!(error instanceof DemoError)) console.error(error)
        setResults(null)
        setStatus(error instanceof DemoError ? 'demo' : error instanceof MissingTokenError ? 'no-token' : 'error')
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [kind, text])

  return (
    <div className="search">
      <div className="search-bar">
      <input
        className="big-input"
        type="search"
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={KINDS[kind].ask}
        aria-label={kind === 'concert' ? 'Buscar artista' : `Buscar ${KINDS[kind].one}`}
      />
      <CloseButton onClose={onClose} />
      </div>
      <p className="search-status" role="status">
        {status === 'loading' && 'Buscando…'}
        {status === 'error' && 'La búsqueda no responde. Prueba otra vez en un momento o añádelo a mano.'}
        {status === 'demo' && 'En la demo no se pueden buscar pelis, pero sí libros y artistas. Puedes añadirla a mano.'}
        {status === 'no-token' && 'Falta TMDB_TOKEN para buscar pelis (está en el README). Mientras, puedes añadirla a mano.'}
        {status === 'idle' && results?.length === 0 && 'Nada con ese nombre. Puedes añadirlo a mano.'}
      </p>
      {results && results.length > 0 && (
        <div className={`results ${status === 'loading' ? 'is-stale' : ''}`}>
          {results.map((result) => (
            <button key={result.sourceId} className="poster-card" onClick={() => onPick(result)}>
              {/* Open Library tarda con las portadas grandes: aquí basta la mediana. */}
              <Poster item={{ ...result, kind, posterUrl: result.posterUrl?.replace('-L.jpg', '-M.jpg') ?? null }} />
              <strong>{result.title}</strong>
              <span>{[result.creator, result.year].filter(Boolean).join(', ')}</span>
            </button>
          ))}
        </div>
      )}
      {!results && status === 'idle' && (
        <div className="search-empty">
          <Domingo />
          <p>{KINDS[kind].hint}</p>
        </div>
      )}
      <div className="actions">
        <button
          type="button"
          onClick={() => onPick({ sourceId: null, title: text, creator: null, year: null, posterUrl: null })}
        >
          Añadir a mano
        </button>
      </div>
    </div>
  )
}

/** Reduce la foto a tamaño póster antes de subirla. */
async function shrink(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 500 / bitmap.width, 1000 / bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fff' // el JPEG no tiene transparencia
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), 'image/jpeg', 0.85),
  )
}

type DetailsProps = {
  draft: MediaItem
  setDraft: (draft: MediaItem) => void
  original: MediaItem | null
  today: DateKey
  data: Data
  onAdded: (item: MediaItem) => void
  onBack: () => void
  onClose: () => void
}

function Details({ draft, setDraft, original, today, data, onAdded, onBack, onClose }: DetailsProps) {
  // Sin póster, las opciones para ponerlo ya salen abiertas.
  const [changing, setChanging] = useState(draft.posterUrl === null)
  const [upload, setUpload] = useState<{ blob: Blob; preview: string } | null>(null)
  const [imageError, setImageError] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const { busy, error, run, submit } = useSubmit(onClose)
  const set = (changes: Partial<MediaItem>) => setDraft({ ...draft, ...changes })

  async function choose(image: Blob | null | undefined) {
    if (!image) return
    try {
      const blob = await shrink(image)
      setUpload({ blob, preview: URL.createObjectURL(blob) })
      setImageError(false)
    } catch (cause) {
      console.error(cause)
      setImageError(true)
    }
  }

  // Imagen propia: en modo local va como data:, en la nube está en el bucket `posters`.
  const isUploaded = upload !== null || /^data:|\/storage\/v1\/object\/public\/posters\//.test(draft.posterUrl ?? '')
  const words = KINDS[draft.kind]
  const title = draft.title.trim()
  const yesterday = addDays(today, -1)
  const isOther = draft.finishedOn !== today && draft.finishedOn !== yesterday
  const hasPoster = upload !== null || draft.posterUrl !== null

  return (
    <form
      className="details"
      onSubmit={submit(async () => {
        await data.saveMedia(
          {
            ...draft,
            title,
            creator: draft.creator?.trim() || null,
            // La estrella se guarda aparte, mientras la ficha está abierta.
            favorite: keepsFavorite(draft, data.media),
          },
          upload?.blob ?? null,
          original?.posterUrl ?? null,
        )
        if (!original) onAdded(draft)
      })}
      onPaste={(event) => {
        const image = [...event.clipboardData.files].find(({ type }) => type.startsWith('image/'))
        if (image) void choose(image)
      }}
    >
      <div className="sheet-top">
        {original ? <FavoriteButton item={original} data={data} withLabel /> : <button type="button" className="back" onClick={onBack}>← Buscar</button>}
        <CloseButton onClose={onClose} />
      </div>
      <div className="details-poster">
        <button type="button" aria-expanded={changing} aria-label={`${hasPoster ? 'Cambiar' : 'Añadir'} ${words.picture}`} onClick={() => setChanging(!changing)}>
          <Poster item={{ ...draft, title: draft.title || (draft.kind === 'concert' ? 'Sin nombre' : 'Sin título'), posterUrl: upload?.preview ?? draft.posterUrl }} />
          <span>{hasPoster ? 'Cambiar' : `Añadir ${words.picture}`}</span>
        </button>
      </div>
      <div className="details-fields">
        <div>
          <textarea
            className="big-input"
            rows={2}
            autoFocus={!draft.title}
            value={draft.title}
            onChange={(event) => set({ title: event.target.value.replace(/\n/g, ' ') })}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
              event.preventDefault()
              if (title) event.currentTarget.form!.requestSubmit()
            }}
            placeholder={words.title}
            aria-label={words.title}
            maxLength={300}
            required
          />
          <input
            className="creator"
            value={draft.creator ?? ''}
            onChange={(event) => set({ creator: event.target.value })}
            placeholder={`${words.creator} (opcional)`}
            aria-label={words.creator}
            maxLength={200}
          />
        </div>

        {changing && (
          <div className="poster-source">
            <button type="button" onClick={() => file.current!.click()}>Subir imagen</button>
            <input
              type="url"
              pattern="https://.*"
              title="Una dirección que empiece por https://"
              aria-label="Enlace a una imagen"
              placeholder={isUploaded ? 'Usando tu imagen' : 'o pega un enlace'}
              value={isUploaded ? '' : (draft.posterUrl ?? '')}
              onChange={(event) => {
                setUpload(null)
                set({ posterUrl: event.target.value.trim() || null })
              }}
            />
          </div>
        )}
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            void choose(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        {imageError && <p className="error" role="alert">No se ha podido leer esa imagen. Prueba con un JPG o PNG.</p>}

        <div className="finished" role="group" aria-label={words.when}>
          <p>{words.when}</p>
          <button type="button" aria-pressed={draft.finishedOn === today} onClick={() => set({ finishedOn: today })}>Hoy</button>
          <button type="button" aria-pressed={draft.finishedOn === yesterday} onClick={() => set({ finishedOn: yesterday })}>Ayer</button>
          <label className={isOther ? 'is-on' : ''}>
            {isOther ? `${dayShort(draft.finishedOn)}${yearOf(draft.finishedOn) === yearOf(today) ? '' : ` ${yearOf(draft.finishedOn)}`}` : 'Otro día'}
            <input
              type="date"
              required
              // Una entrada comprada es para un día que aún no ha llegado.
              max={draft.kind === 'concert' ? undefined : today}
              aria-label="Otro día"
              value={draft.finishedOn}
              onClick={(event) => event.currentTarget.showPicker?.()}
              onChange={(event) => event.target.value && set({ finishedOn: event.target.value })}
            />
          </label>
          {draft.kind === 'concert' && (
            <label className={`finished-time ${draft.startTime ? 'is-on' : ''}`}>
              {draft.startTime ?? '+ Hora'}
              <input
                type="time"
                aria-label="Hora de inicio (opcional)"
                value={draft.startTime ?? ''}
                onClick={(event) => event.currentTarget.showPicker?.()}
                onChange={(event) => set({ startTime: event.target.value || null })}
              />
            </label>
          )}
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          {original && <DeleteButton disabled={busy} onDelete={() => run(() => data.deleteMedia(original))} />}
          <button className="primary" disabled={busy || !title}>
            {busy ? 'Guardando…' : original ? 'Guardar' : `Añadir ${words.one}`}
          </button>
        </div>
      </div>
    </form>
  )
}
