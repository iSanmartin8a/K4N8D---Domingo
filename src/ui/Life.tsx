import { useState } from 'react'
import { addMonths, lifeWeeks, LIFE_YEARS, YEAR_WEEKS } from '../dates.ts'
import type { DateKey } from '../types.ts'
import { Dialog, useSubmit } from './Dialog.tsx'
import { Domingo } from './Domingo.tsx'

const WEEKS = LIFE_YEARS * YEAR_WEEKS
const CELL = 10
const DECADES = Array.from({ length: LIFE_YEARS / 10 }, (_, i) => i * 10)
const number = new Intl.NumberFormat('es-ES', { useGrouping: 'always' })

/** Un solo trazo con todos los cuadraditos: 5.2 elementos sueltos irían lentos. */
const squares = (from: number, to: number) => {
  let path = ''
  for (let week = from; week < to; week++) {
    const x = (week % YEAR_WEEKS) * CELL + 1
    const y = Math.floor(week / YEAR_WEEKS) * CELL + 1
    path += `M${x + 2.5} ${y}h3a2.5 2.5 0 0 1 2.5 2.5v3a2.5 2.5 0 0 1-2.5 2.5h-3a2.5 2.5 0 0 1-2.5-2.5v-3a2.5 2.5 0 0 1 2.5-2.5z`
  }
  return path
}
const ALL = squares(0, WEEKS)

export function LifeButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="theme" onClick={onOpen} aria-label="Tu vida en semanas" title="Tu vida en semanas (V)">
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={2 + (i % 3) * 6} y={2 + Math.floor(i / 3) * 6} width="4.4" height="4.4" rx="1.4" fill={i < 4 ? 'var(--accent)' : 'currentColor'} />
        ))}
      </svg>
    </button>
  )
}

type Props = {
  birthdate: DateKey | null
  today: DateKey
  onSave: (birthdate: DateKey) => Promise<void>
  onClose: () => void
}

/** La vida en semanas: cada fila es un año, de cumpleaños a cumpleaños. */
export function LifeDialog({ birthdate, today, onSave, onClose }: Props) {
  const [editing, setEditing] = useState(!birthdate)
  const [draft, setDraft] = useState(birthdate ?? '')
  const { busy, error, submit } = useSubmit(() => setEditing(false))
  const lived = birthdate ? Math.min(lifeWeeks(birthdate, today), WEEKS) : 0
  const left = WEEKS - lived

  return (
    <Dialog label="Tu vida en semanas" className="life" onClose={onClose}>
      <div className="life-text">
        <Domingo />
        {editing || !birthdate ? (
          <form onSubmit={submit(() => onSave(draft))}>
            <h2>Tu vida en semanas</h2>
            <p>Cada cuadradito es una semana y cada fila, un año. Cien filas, cien años.</p>
            <label>
              ¿Cuándo naciste?
              <input
                type="date"
                required
                autoFocus
                min={addMonths(today, -12 * LIFE_YEARS)}
                max={today}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="actions">
              <button type="button" onClick={() => (birthdate ? setEditing(false) : onClose())}>Cancelar</button>
              <button className="primary" disabled={busy}>{busy ? 'Guardando…' : 'Ver mi vida'}</button>
            </div>
          </form>
        ) : (
          <>
            <h2><b>{number.format(left)}</b> domingos te quedan hasta los cien.</h2>
            <p>
              Has vivido {number.format(lived)} semanas, el {Math.floor((lived / WEEKS) * 100)} % del camino. Aprovecha esta.
            </p>
            <div className="actions">
              <button type="button" onClick={() => setEditing(true)}>Cambiar fecha</button>
              <button type="button" className="primary" onClick={onClose}>Cerrar</button>
            </div>
          </>
        )}
      </div>
      <svg
        className="life-grid"
        viewBox={`-26 0 ${YEAR_WEEKS * CELL + 26} ${LIFE_YEARS * CELL}`}
        role="img"
        aria-label={birthdate ? `${number.format(lived)} semanas vividas de ${number.format(WEEKS)}` : 'Cien años en semanas'}
      >
        {DECADES.map((age) => (
          <text key={age} x="-8" y={age * CELL + 9} textAnchor="end">{age}</text>
        ))}
        <path className="life-all" d={ALL} />
        {/* La clave repite la animación al cambiar de fecha. */}
        {lived > 0 && <path key={lived} className="life-lived" d={squares(0, lived)} />}
        {birthdate && left > 0 && <path key={`now-${lived}`} className="life-now" d={squares(lived, lived + 1)} />}
      </svg>
    </Dialog>
  )
}
