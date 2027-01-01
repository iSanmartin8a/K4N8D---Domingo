import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { GET as artists } from './api/artists.ts'
import { GET as movies } from './api/movies.ts'

// En producción Vercel sirve la carpeta api; en desarrollo lo hace Vite.
const localApi = (): Plugin => ({
  name: 'local-api',
  configureServer(server) {
    for (const [path, get] of Object.entries({ movies, artists })) server.middlewares.use(`/api/${path}`, async (req, res) => {
      const response = await get(
        new Request(new URL(req.originalUrl ?? '/', 'http://localhost'), {
          headers: { authorization: req.headers.authorization ?? '' },
        }),
      )
      res.statusCode = response.status
      res.setHeader('content-type', 'application/json')
      res.end(await response.text())
    })
  },
})

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'TMDB_TOKEN']) {
    if (env[key]) process.env[key] = env[key]
  }
  return {
    // Publicada vive en sanmartin8a.dev/domingo; vercel.json le quita ese prefijo.
    base: command === 'build' ? '/domingo/' : '/',
    plugins: [react(), localApi()],
    // Navegadores con light-dark(): si Vite lo traduce para otros más viejos, el botón de tema deja de funcionar.
    build: { cssTarget: ['chrome123', 'safari17.5', 'firefox120'] },
    server: { port: 5180, strictPort: true },
  }
})
