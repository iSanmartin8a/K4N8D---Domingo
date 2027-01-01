# Domingo

Calendario minimalista (semana, mes y año) con categorías y una estantería de
pelis vistas, libros leídos y conciertos. React + Vite, Supabase y Vercel.

```bash
npm install
npm run dev     # http://localhost:5180
npm test        # fechas, colocación de eventos y permisos de la base de datos
```

Sin configurar nada funciona en **modo local**: los datos se quedan en ese
navegador. Para entrar con Google y tenerlo en todas partes, sigue estos pasos.
Lo guardado en modo local no se traspasa a la cuenta.

## 1. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega `supabase/schema.sql` entero y ejecútalo.
   Si ya lo tenías de antes, ejecuta solo los archivos `supabase/2027-01-*.sql`.
3. Copia `.env.example` como `.env.local` y pon la URL del proyecto y la clave *publishable*.

## 2. Entrar con Google

1. En [Google Cloud Console](https://console.cloud.google.com/auth/clients), crea un
   cliente OAuth de tipo **Aplicación web**.
2. En *URI de redirección autorizados* pon `https://<tu-proyecto>.supabase.co/auth/v1/callback`.
3. En Supabase, **Authentication → Providers → Google**: actívalo y pega el ID y el secreto.
4. En **Authentication → URL Configuration**, pon `https://sanmartin8a.dev/domingo` como *Site URL*
   y añade `http://localhost:5180` a *Redirect URLs*.

## 3. Buscar pelis

Pide una clave gratuita en [TMDB](https://www.themoviedb.org/settings/api) y copia el
**token de acceso de lectura** en `TMDB_TOKEN`. Los libros usan Open Library y los
conciertos, Deezer (`api/artists.ts`), ambos sin clave.

## 4. Publicar

Se publica en Vercel al subir a `main`, en su propio proyecto (preset **Vite**) y con
las tres variables de `.env.example`. `api/movies.ts` se publica solo como función.

Se ve en [sanmartin8a.dev/domingo](https://sanmartin8a.dev/domingo): el portfolio reenvía
esa ruta aquí. Por eso la compilación lleva el prefijo `/domingo/` y `vercel.json` lo quita.

## Atajos

`S` semana · `M` mes · `A` año · `←` `→` moverse · `H` hoy · `N` nuevo evento, `V` tu vida en semanas

En el año: clic para ver un día, arrastrar para abrir un rango y `⌘` o `Ctrl` + clic
para juntar días sueltos (`Intro` los abre, `Esc` los quita).
En el móvil, mantén pulsado un día y arrastra, o ve tocando más.

## Estructura

| Ruta | Qué hay |
| --- | --- |
| `src/store/` | Dónde se guarda: `cloud.ts` (Supabase) o `local.ts` (navegador) |
| `src/dates.ts`, `src/layout.ts` | Fechas y colocación de eventos, sin interfaz |
| `src/ui/` | Vistas, diálogos y estantería |
| `src/store/demo.ts` | «Probar sin cuenta»: modo local con datos de ejemplo |
| `api/movies.ts` | Busca en TMDB sin exponer el token |
| `supabase/schema.sql` | Tablas, permisos por cuenta y pósters |
