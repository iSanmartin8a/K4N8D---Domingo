import { useEffect, useState, useSyncExternalStore } from 'react'
import { localKey } from './dates.ts'

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    () => matchMedia(query).matches,
  )
}
export const useIsPhone = () => useMediaQuery('(max-width: 720px)')

/** Hora actual, al minuto: mueve la línea de «ahora» y cambia de día a medianoche. */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return { today: localKey(now), minutes: now.getHours() * 60 + now.getMinutes() }
}

export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`almanaque:ui:${key}`)
      return raw === null ? initial : JSON.parse(raw)
    } catch {
      return initial
    }
  })
  useEffect(() => localStorage.setItem(`almanaque:ui:${key}`, JSON.stringify(value)), [key, value])
  return [value, setValue] as const
}
