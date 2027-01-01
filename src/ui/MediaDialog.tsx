import { useEffect, useRef, useState } from 'react'
import { MissingTokenError, search, type SearchResult } from '../search.ts'
import type { DateKey, MediaItem, MediaKind } from '../types.ts'
import type { Data } from '../useData.ts'
import { DeleteButton, Dialog, useSubmit } from './Dialog.tsx'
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
  const start = (from: Omit<SearchResult, 'sourceId'> & { sourceId: string | null }) =>
    setDraft({ ...from, id: crypto.randomUUID(), kind, finishedOn: defaultDate })

  const noun = kind === 'movie' ? 'peli' : 'libro'
  return (
    <Dialog label={item ? `Editar ${noun}` : `Añadir ${noun}`} className="wide" onClose={onClose}>
      {draft ? (
        <Details draft={draft} setDraft={setDraft} original={item} today={today} data={data} onAdded={onAdded} onClose={onClose} />
      ) : (
        <Search kind={kind} onPick={start} />
      )}
    </Dialog>
  )
}

type SearchProps = {
  kind: MediaKind
  onPick: (result: Omit<SearchResult, 'sourceId'> & { sourceId: string | null }) => void
}

function Search({ kind, onPick }: SearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[] | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'no-token'>('idle')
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
        console.error(error)
        setResults(null)
        setStatus(error instanceof MissingTokenError ? 'no-token' : 'error')
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [kind, text])

  return (
    <div className="search">
      <input
        className="big-input"
        type="search"
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={kind === 'movie' ? '¿Qué peli has visto?' : '¿Qué libro has leído?'}
        aria-label={kind === 'movie' ? 'Buscar peli' : 'Buscar libro'}
      />
      <p className="search-status" role="status">
        {status === 'loading' && 'Buscando…'}
        {status === 'error' && 'La búsqueda no responde. Prueba otra vez en un momento o añádelo a mano.'}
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
  onClose: () => void
}

function Details({ draft, setDraft, original, today, data, onAdded, onClose }: DetailsProps) {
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
  const isUploaded = /^data:|\/storage\/v1\/object\/public\/posters\//.test(draft.posterUrl ?? '')
  return (
    <form
      className="details"
      onSubmit={submit(async () => {
        await data.saveMedia(
          { ...draft, title: draft.title.trim(), creator: draft.creator?.trim() || null },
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
      <div className="details-poster">
        <Poster item={{ ...draft, title: draft.title || 'Sin título', posterUrl: upload?.preview ?? draft.posterUrl }} />
        <button type="button" onClick={() => file.current!.click()}>Subir póster</button>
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
      </div>
      <div className="details-fields">
        <input
          className="big-input"
          autoFocus={!draft.title}
          value={draft.title}
          onChange={(event) => set({ title: event.target.value })}
          placeholder="Título"
          aria-label="Título"
          maxLength={300}
          pattern=".*\S.*"
          required
        />
        <label>
          {draft.kind === 'movie' ? 'Dirección' : 'Autor'}
          <input value={draft.creator ?? ''} onChange={(event) => set({ creator: event.target.value })} maxLength={200} />
        </label>
        <label>
          {draft.kind === 'movie' ? 'La vi el' : 'Lo terminé el'}
          <input
            type="date"
            required
            max={today}
            value={draft.finishedOn}
            onChange={(event) => event.target.value && set({ finishedOn: event.target.value })}
          />
        </label>
        <label>
          Enlace a un póster
          <input
            type="url"
            pattern="https://.*"
            title="Una dirección que empiece por https://"
            placeholder={upload || isUploaded ? 'Usando tu imagen' : 'https://…'}
            value={upload || isUploaded ? '' : (draft.posterUrl ?? '')}
            onChange={(event) => {
              setUpload(null)
              set({ posterUrl: event.target.value.trim() || null })
            }}
          />
        </label>
        {imageError && <p className="error" role="alert">No se ha podido leer esa imagen. Prueba con un JPG o PNG.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          {original && <DeleteButton disabled={busy} onDelete={() => run(() => data.deleteMedia(original))} />}
          <button type="button" onClick={onClose}>Cancelar</button>
          <button className="primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </div>
    </form>
  )
}
