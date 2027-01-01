// Busca artistas en Deezer. Es una API pública y sin clave, pero no admite
// llamadas desde el navegador de otra web. No pide sesión: también vale en la demo.

type DeezerArtist = { id: number; name: string; picture_big?: string }

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100)
  if (!query) return Response.json({ results: [] })
  try {
    const response = await fetch(`https://api.deezer.com/search/artist?${new URLSearchParams({ q: query, limit: '12' })}`)
    // Deezer responde 200 también cuando falla, sin `data`.
    const { data } = (await response.json()) as { data?: DeezerArtist[] }
    if (!data) return Response.json({ error: 'deezer_error' }, { status: 502 })
    return Response.json(
      {
        results: data.map(({ id, name, picture_big: picture }) => ({
          sourceId: `deezer:${id}`,
          title: name,
          creator: null,
          year: null,
          // Sin foto, la dirección viene con el identificador vacío.
          posterUrl: picture && !picture.includes('/artist//') ? picture : null,
        })),
      },
      { headers: { 'cache-control': 'public, s-maxage=86400' } },
    )
  } catch {
    return Response.json({ error: 'network_error' }, { status: 502 })
  }
}
