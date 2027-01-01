import { useState } from 'react'
import { daysInMonth, localKey, makeKey, yearOf } from '../dates.ts'
import { startDemo } from '../store/demo.ts'
import { supabase } from '../store/supabase.ts'
import { Domingo } from './Domingo.tsx'
import { Signature } from './Signature.tsx'

export function Login() {
  const [error, setError] = useState(false)
  const today = localKey()
  const year = yearOf(today)

  async function signIn() {
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: new URL(import.meta.env.BASE_URL, location.origin).href.replace(/\/$/, '') },
    })
    setError(!!error)
  }

  return (
    <main className="login">
      <div className="login-year" aria-hidden>
        {Array.from({ length: 12 }, (_, month) => (
          <div key={month}>
            {Array.from({ length: daysInMonth(year, month + 1) }, (_, day) => {
              const key = makeKey(year, month + 1, day + 1)
              return <i key={day} className={key === today ? 'is-today' : key < today ? 'is-past' : ''} />
            })}
          </div>
        ))}
      </div>
      <div className="login-hero">
        <div>
          <h1>Domingo</h1>
          <p>Tus días, pelis, libros y conciertos de {year}.</p>
          <button onClick={signIn}>
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden>
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z" />
              <path fill="#FBBC05" d="M3.97 10.71a5.4 5.4 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3.01-2.33z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
            </svg>
            Entrar con Google
          </button>
          <button className="login-demo" onClick={startDemo}>Probar sin cuenta</button>
          {error && <p role="alert">No se ha podido abrir Google. Inténtalo otra vez.</p>}
        </div>
        <Domingo />
      </div>
      <Signature />
    </main>
  )
}
