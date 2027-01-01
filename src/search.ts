import { isDemo } from './store/demo.ts'
import { supabase } from './store/supabase.ts'
import type { MediaKind } from './types.ts'

export type SearchResult = {
  sourceId: string
  title: string
  creator: string | null
  year: number | null
  posterUrl: string | null
}

export class MissingTokenError extends Error {}
/** La búsqueda de pelis gasta un token privado: solo responde a quien tiene cuenta. */
export class DemoError extends Error {}

async function searchMovies(query: string, signal: AbortSignal): Promise<SearchResult[]> {
  if (isDemo) throw new DemoError()
  const session = (await supabase?.auth.getSession())?.data.session
  const response = await fetch(`${import.meta.env.BASE_URL}api/movies?${new URLSearchParams({ q: query })}`, {
    signal,
    headers: session ? { authorization: `Bearer ${session.access_token}` } : {},
  })
  if (response.status === 501) throw new MissingTokenError()
  if (!response.ok) throw new Error(`Búsqueda de pelis: ${response.status}`)
  return (await response.json()).results
}

type OpenLibraryDoc = {
  key: string
  title: string
  author_name?: string[]
  first_publish_year?: number
  cover_i?: number
  editions?: { docs: { title?: string; cover_i?: number }[] }
}

async function searchBooks(query: string, signal: AbortSignal): Promise<SearchResult[]> {
  const params = new URLSearchParams({
    q: query,
    lang: 'es', // prefiere el título y la portada de la edición en español
    limit: '12',
    fields: 'key,title,author_name,first_publish_year,cover_i,editions,editions.title,editions.cover_i',
  })
  const response = await fetch(`https://openlibrary.org/search.json?${params}`, { signal })
  if (!response.ok) throw new Error(`Búsqueda de libros: ${response.status}`)
  const { docs } = (await response.json()) as { docs: OpenLibraryDoc[] }
  return docs.map((doc) => {
    const edition = doc.editions?.docs[0]
    const cover = edition?.cover_i ?? doc.cover_i
    return {
      sourceId: `openlibrary:${doc.key}`,
      title: edition?.title ?? doc.title,
      creator: doc.author_name?.[0] ?? null,
      year: doc.first_publish_year ?? null,
      posterUrl: cover && cover > 0 ? `https://covers.openlibrary.org/b/id/${cover}-L.jpg` : null,
    }
  })
}

async function searchArtists(query: string, signal: AbortSignal): Promise<SearchResult[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}api/artists?${new URLSearchParams({ q: query })}`, { signal })
  if (!response.ok) throw new Error(`Búsqueda de artistas: ${response.status}`)
  return (await response.json()).results
}

const SEARCHES = { movie: searchMovies, book: searchBooks, concert: searchArtists }
export const search = (kind: MediaKind, query: string, signal: AbortSignal) => SEARCHES[kind](query, signal)
