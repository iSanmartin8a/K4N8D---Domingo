import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { App } from './App.tsx'
import { supabase } from './store/supabase.ts'
import { Login } from './ui/Login.tsx'

export function Root() {
  // undefined = todavía no se sabe si hay sesión.
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) return <App user={null} />
  if (session === undefined) return null
  if (!session) return <Login />
  const { email = '', user_metadata: meta } = session.user
  return <App key={session.user.id} user={{ email, avatar: meta.avatar_url ?? null, birthdate: meta.birthdate ?? null }} />
}
