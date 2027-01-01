import { useEffect } from 'react'

const MOODS = { listo: 'domingo.svg', dormido: 'domingo-dormido.svg', fiesta: 'domingo-fiesta.svg' }
type Props = { mood?: keyof typeof MOODS; peek?: boolean }

/** La mascota: entera, o asomándose desde el borde de abajo (`peek`). */
export const Domingo = ({ mood = 'listo', peek = false }: Props) => (
  <span className={`domingo ${peek ? 'is-peeking' : ''}`} aria-hidden>
    <img src={import.meta.env.BASE_URL + MOODS[mood]} alt="" draggable={false} />
  </span>
)

/** Salta con los guantes en alto y se va solo. */
export function Celebration({ text, onDone }: { text: string; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 3800) // lo que dura la animación de styles.css
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="celebration" role="status">
      <p>{text}</p>
      <Domingo mood="fiesta" />
    </div>
  )
}
