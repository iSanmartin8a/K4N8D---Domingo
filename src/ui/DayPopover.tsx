import { useEffect, useLayoutEffect, useRef } from 'react'
import { dayLong } from '../dates.ts'
import type { CalendarEvent, Category, DateKey, MediaItem } from '../types.ts'
import { Domingo } from './Domingo.tsx'
import { Poster } from './Poster.tsx'
import { colorStyle, timeLabel } from './view.ts'

type Props = {
  day: DateKey
  /** Casilla pulsada, para abrirse a su lado. */
  anchor: HTMLElement
  events: CalendarEvent[]
  media: MediaItem[]
  categories: Category[]
  onEdit: (event: CalendarEvent) => void
  onNew: () => void
  onWeek: () => void
  onClose: () => void
}

const MARGIN = 10

/** Lo que hay en un día, sin salir de la vista. Se cierra con Esc, al pulsar fuera, al desplazar la página o al perder el foco. */
export function DayPopover({ day, anchor, events, media, categories, onEdit, onNew, onWeek, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const sorted = [...events].sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))

  useLayoutEffect(() => {
    const popover = ref.current!
    popover.showPopover()
    const cell = anchor.getBoundingClientRect()
    const { width, height } = popover.getBoundingClientRect()
    const below = cell.bottom + 6
    const top = below + height + MARGIN <= innerHeight ? below : cell.top - 6 - height
    const left = cell.left + cell.width / 2 - width / 2
    popover.style.top = `${Math.max(MARGIN, top)}px`
    popover.style.left = `${Math.max(MARGIN, Math.min(left, innerWidth - width - MARGIN))}px`
    popover.focus({ preventScroll: true })
  }, [anchor])

  useEffect(() => {
    const popover = ref.current!
    const controller = new AbortController()
    const { signal } = controller
    const close = () => popover.hidePopover()
    // En captura, para enterarse también de lo que se desplaza dentro de la página.
    // La rueda cuenta aparte: en escritorio el año cabe entero y no hay nada que desplazar.
    for (const type of ['scroll', 'wheel'])
      document.addEventListener(type, (event) => {
        if (!popover.contains(event.target as Node)) close()
      }, { signal, capture: true, passive: true })
    // Sin destino no se cierra: Safari no da el foco a los botones al pulsarlos.
    popover.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !popover.contains(event.relatedTarget as Node)) close()
    }, { signal })
    addEventListener('blur', close, { signal })
    return () => controller.abort()
  }, [])

  return (
    <div
      ref={ref}
      popover="auto"
      tabIndex={-1}
      role="dialog"
      aria-label={dayLong(day)}
      className="day-popover"
      onToggle={(event) => event.newState === 'closed' && onClose()}
    >
      <h2>{dayLong(day)}</h2>
      {sorted.map((event) => (
        <button key={event.id} className="row" style={colorStyle(event, categories)} onClick={() => onEdit(event)}>
          <strong>{event.title}</strong>
          <time>{timeLabel(event)}</time>
        </button>
      ))}
      {media.map((item) => (
        <div key={item.id} className="day-popover-media">
          <Poster item={item} />
          <span>{item.title}</span>
        </div>
      ))}
      {events.length + media.length === 0 && (
        <div className="day-popover-empty">
          <p>Nada este día. Domingo aprovecha para dormir.</p>
          <Domingo peek mood="dormido" />
        </div>
      )}
      <div className="day-popover-actions">
        <button onClick={onNew}>+ Evento</button>
        <button onClick={onWeek}>Ver semana</button>
      </div>
    </div>
  )
}
