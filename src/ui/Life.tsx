import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { addMonths, lifeWeeks, LIFE_YEARS, YEAR_WEEKS } from '../dates.ts'
import { useIsPhone } from '../hooks.ts'
import type { DateKey } from '../types.ts'
import { CloseButton, Dialog, useSubmit } from './Dialog.tsx'
import { Domingo } from './Domingo.tsx'

const WEEKS = LIFE_YEARS * YEAR_WEEKS
const CELL = 10
const DECADES = Array.from({ length: LIFE_YEARS / 10 }, (_, i) => i * 10)
const number = new Intl.NumberFormat('es-ES', { useGrouping: 'always' })

type Cell = { width: number; height: number }
const SQUARE: Cell = { width: CELL, height: CELL }

/** Un solo trazo con todos los cuadraditos: 5.200 elementos sueltos irían lentos. */
const squares = (from: number, to: number, { width, height }: Cell) => {
  const gap = Math.min(width, height) * 0.2
  const w = width - gap
  const h = height - gap
  const r = Math.min(w, h) * 0.31
  const arc = (x: number, y: number) => `a${r} ${r} 0 0 1 ${x} ${y}`
  const shape = `h${w - 2 * r}${arc(r, r)}v${h - 2 * r}${arc(-r, r)}h${2 * r - w}${arc(-r, -r)}v${2 * r - h}${arc(r, -r)}z`
  let path = ''
  for (let week = from; week < to; week++) {
    const x = (week % YEAR_WEEKS) * width + gap / 2 + r
    const y = Math.floor(week / YEAR_WEEKS) * height + gap / 2
    path += `M${x.toFixed(2)} ${y.toFixed(2)}${shape}`
  }
  return path
}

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
      <div className="life-close"><CloseButton onClose={onClose} /></div>
      {editing || !birthdate ? (
        <form className="life-text" onSubmit={submit(() => onSave(draft))}>
          <h2>Tu vida en semanas</h2>
          <p>Cada fila es un año y cada cuadradito, una semana. Cien años de un vistazo.</p>
          <label>
            ¿Cuándo naciste?
            <input
              type="date"
              required
              min={addMonths(today, -12 * LIFE_YEARS)}
              max={today}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            {birthdate && <button type="button" onClick={() => setEditing(false)}>Cancelar</button>}
            <button className="primary" disabled={busy}>{busy ? 'Guardando…' : 'Ver mi vida'}</button>
          </div>
        </form>
      ) : (
        <div className="life-text">
          <h2><b>{number.format(left)}</b> domingos te quedan hasta los cien</h2>
          <p>
            Llevas {number.format(lived)} semanas, el {Math.floor((lived / WEEKS) * 100)} %.{' '}
            <button type="button" className="link" onClick={() => setEditing(true)}>Cambiar fecha</button>
          </p>
        </div>
      )}
      <Domingo />
      <LifeGrid lived={lived} hasBirthdate={birthdate !== null} />
    </Dialog>
  )
}

function LifeGrid({ lived, hasBirthdate }: { lived: number; hasBirthdate: boolean }) {
  const isPhone = useIsPhone()
  const svg = useRef<SVGSVGElement>(null)
  const [room, setRoom] = useState<Cell | null>(null)

  // En el móvil se dibuja a la medida del hueco: de lado a lado y con los cien años a la vista.
  useLayoutEffect(() => {
    if (!isPhone) return setRoom(null)
    const element = svg.current!
    const measure = () => setRoom({ width: element.clientWidth, height: element.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [isPhone])

  const margin = room ? 20 : 26
  const width = room ? (room.width - margin) / YEAR_WEEKS : CELL
  const cell = room ? { width, height: Math.min(width, room.height / LIFE_YEARS) } : SQUARE
  const all = useMemo(() => squares(0, WEEKS, cell), [cell.width, cell.height])

  return (
    <svg
      ref={svg}
      className="life-grid"
      viewBox={`${-margin} 0 ${YEAR_WEEKS * cell.width + margin} ${room ? room.height : LIFE_YEARS * CELL}`}
      role="img"
      aria-label={hasBirthdate ? `${number.format(lived)} semanas vividas de ${number.format(WEEKS)}` : 'Cien años en semanas'}
    >
      {DECADES.map((age) => (
        <text key={age} x="-8" y={(age + 0.5) * cell.height} dominantBaseline="central" textAnchor="end">{age}</text>
      ))}
      <path className="life-all" d={all} />
      {/* La clave repite la animación al cambiar de fecha. */}
      {lived > 0 && <path key={lived} className="life-lived" d={squares(0, lived, cell)} />}
      {hasBirthdate && lived < WEEKS && <path key={`now-${lived}`} className="life-now" d={squares(lived, lived + 1, cell)} />}
    </svg>
  )
}
