// Busca películas en TMDB sin exponer el token en el navegador.
// Con Supabase configurado, solo responde a quien haya iniciado sesión.

const json = (body: unknown, status = 200) => Response.json(body, { status })

async function isSignedIn(request: Request) {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  // Sin Supabase solo vale en tu ordenador: publicado, sería un proxy abierto.
  if (!url || !key) return !process.env.VERCEL
  const authorization = request.headers.get('authorization')
  if (!authorization) return false
  const response = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization } })
  return response.ok
}

type TmdbMovie = { id: number; title: string; release_date?: string; poster_path: string | null }

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100)
  if (!query) return json({ results: [] })
  const token = process.env.TMDB_TOKEN
  if (!token) return json({ error: 'missing_token' }, 501)

  try {
    if (!(await isSignedIn(request))) return json({ error: 'unauthorized' }, 401)
    const params = new URLSearchParams({ query, language: 'es-ES', include_adult: 'false' })
    const response = await fetch(`https://api.themoviedb.org/3/search/movie?${params}`, {
      headers: { authorization: `Bearer ${token}` },
    })
    if (!response.ok) return json({ error: 'tmdb_error' }, 502)
    const data = (await response.json()) as { results: TmdbMovie[] }
    return json({
      results: data.results.slice(0, 12).map((movie) => ({
        sourceId: `tmdb:${movie.id}`,
        title: movie.title,
        creator: null,
        year: Number(movie.release_date?.slice(0, 4)) || null,
        posterUrl: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null,
      })),
    })
  } catch {
    return json({ error: 'network_error' }, 502)
  }
}
