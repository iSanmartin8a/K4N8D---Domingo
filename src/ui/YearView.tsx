import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { dayLong, dayOf, daysBetween, daysInMonth, makeKey, monthName, monthOf, monthShort, weekdayOf, yearOf } from '../dates.ts'
import { useIsPhone } from '../hooks.ts'
import { eventsByDay } from '../layout.ts'
import type { DateKey, MediaItem } from '../types.ts'
import { DayPopover } from './DayPopover.tsx'
import { colorOf, type ViewProps } from './view.ts'

const HOLD = 320 // ms
const COLUMNS = 37 // 31 días más un desfase máximo de 6

/** Franjas iguales, una por categoría (hasta 3). */
function fill(colors: string[]) {
  const unique = [...new Set(colors)].slice(0, 3)
  const step = 100 / unique.length
  return `linear-gradient(135deg, ${unique.map((color, i) => `${color} ${i * step}% ${(i + 1) * step}%`).join(', ')})`
}

const dayAt = (x: number, y: number) =>
  document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-day]')?.dataset.day

type Props = ViewProps & { media: MediaItem[]; onOpenDays: (days: DateKey[]) => void }

/**
 * El año entero en una lámina: cada mes es una fila y los días de la semana
 * caen siempre en la misma columna. En el móvil son doce meses pequeños.
 * Con ratón, arrastrar abre un rango y ⌘ o Ctrl suman días sueltos. Con el dedo,
 * mantener pulsado empieza a elegir: se puede arrastrar o ir tocando más días.
 */
export function YearView({ cursor, today, events, categories, media, onOpen, onNew, onEdit, onOpenDays }: Props) {
  const [picked, setPicked] = useState<{ day: DateKey; anchor: HTMLElement } | null>(null)
  const year = yearOf(cursor)
  const byDay = useMemo(() => eventsByDay(events, makeKey(year, 1, 1), makeKey(year, 12, 31)), [events, year])
  const [selection, setSelection] = useState<ReadonlySet<DateKey>>(new Set())
  const isPhone = useIsPhone()
  const root = useRef<HTMLDivElement>(null)
  // Mantener pulsado acaba en un clic que no debe abrir el día.
  const held = useRef(false)
  const toggle = (day: DateKey) =>
    setSelection((current) => {
      const next = new Set(current)
      if (!next.delete(day)) next.add(day)
      return next
    })
  const openSelection = () => onOpenDays([...selection].sort())

  useEffect(() => {
    if (!selection.size) return
    const onKey = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') setSelection(new Set())
      else if (event.key === 'Enter' && !(event.target as HTMLElement).closest('.selection')) openSelection()
      else return
      event.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  useLayoutEffect(() => {
    if (isPhone) root.current!.querySelector('.is-current')?.scrollIntoView({ block: 'nearest' })
  }, [isPhone])

  /** Con el dedo: un toque abre el día y arrastrar desplaza; solo se elige tras mantener pulsado. */
  function startHold(event: ReactPointerEvent, start: DateKey) {
    const { clientX, clientY } = event
    const base = selection
    let current = start
    const controller = new AbortController()
    const { signal } = controller
    const timer = setTimeout(() => {
      held.current = true
      navigator.vibrate?.(12)
      setSelection(new Set([...base, start]))
    }, HOLD)
    const stop = () => {
      clearTimeout(timer)
      controller.abort()
    }
    addEventListener('pointermove', (move) => {
      if (!held.current) {
        if (Math.hypot(move.clientX - clientX, move.clientY - clientY) > 8) stop()
        return
      }
      const day = dayAt(move.clientX, move.clientY)
      if (!day || day === current) return
      current = day
      setSelection(new Set([...base, ...daysBetween(start, day)]))
    }, { signal })
    // Mientras se elige, la página no se desplaza.
    document.addEventListener('touchmove', (move) => held.current && move.preventDefault(), { signal, passive: false })
    addEventListener('pointerup', stop, { signal })
    addEventListener('pointercancel', stop, { signal })
  }

  function startDrag(event: ReactPointerEvent) {
    const start = dayAt(event.clientX, event.clientY)
    held.current = false
    if (event.button !== 0 || !event.isPrimary || !start) return
    if (event.pointerType === 'touch') return startHold(event, start)
    const adding = event.metaKey || event.ctrlKey
    const base = adding ? selection : new Set<DateKey>()
    let current = start
    let moved = false
    const controller = new AbortController()
    const { signal } = controller

    addEventListener('pointermove', (move) => {
      const day = dayAt(move.clientX, move.clientY)
      if (!day || day === current) return
      current = day
      moved = true
      setSelection(new Set([...base, ...daysBetween(start, day)]))
    }, { signal })
    addEventListener('pointerup', () => {
      controller.abort()
      if (adding) {
        if (moved) return
        const next = new Set(base)
        if (!next.delete(start)) next.add(start)
        setSelection(next)
      } else if (current !== start) onOpenDays(daysBetween(start, current))
      // Un clic normal, o volver al día de partida, deja de seleccionar.
      else setSelection(new Set())
    }, { signal })
    addEventListener('pointercancel', () => {
      controller.abort()
      setSelection(base)
    }, { signal })
  }


  const dayButton = (day: DateKey, style: CSSProperties) => {
    const list = byDay.get(day) ?? []
    return (
      <button
        key={day}
        data-day={day}
        tabIndex={-1}
        className={`year-day ${weekdayOf(day) > 4 ? 'is-weekend' : ''} ${list.length ? 'is-busy' : ''} ${day === today ? 'is-today' : ''} ${selection.has(day) ? 'is-selected' : ''}`}
        style={{ ...style, ...(list.length && { background: fill(list.map((event) => colorOf(event, categories))) }) }}
        aria-label={dayLong(day)}
        title={isPhone ? undefined : [dayLong(day), ...list.map((event) => `· ${event.title}`)].join('\n')}
        onClick={(event) => {
          if (held.current || event.metaKey || event.ctrlKey) return
          if (isPhone && selection.size) toggle(day)
          else setPicked({ day, anchor: event.currentTarget })
        }}
      >
        {dayOf(day)}
      </button>
    )
  }
  const months = Array.from({ length: 12 }, (_, i) => makeKey(year, i + 1, 1))
  const monthDays = (first: DateKey) =>
    Array.from({ length: daysInMonth(year, monthOf(first)) }, (_, i) => makeKey(year, monthOf(first), i + 1))

  return (
    <div
      ref={root}
      className={`${isPhone ? 'year-phone' : 'year'} ${selection.size ? 'is-selecting' : ''}`}
      onPointerDown={startDrag}
      // En Mac, Ctrl + clic abriría el menú contextual; en Android, mantener pulsado.
      onContextMenu={(event) => (event.ctrlKey || isPhone) && event.preventDefault()}
    >
      {isPhone
        ? months.map((first) => {
            const isCurrent = today.startsWith(first.slice(0, 7))
            return (
              <section key={first} className={isCurrent ? 'is-current' : ''}>
                <button className="year-month" aria-label={`Ver ${monthName(first)}`} onClick={() => onOpen('month', first)}>
                  {monthName(first)}
                </button>
                <div>{monthDays(first).map((day, i) => dayButton(day, i ? {} : { gridColumn: weekdayOf(day) + 1 }))}</div>
              </section>
            )
          })
        : (
          <>
            {Array.from({ length: COLUMNS }, (_, i) => (
              <span key={i} className={`year-weekday ${i % 7 > 4 ? 'is-weekend' : ''}`} style={{ gridArea: `1 / ${i + 2}` }} aria-hidden>
                {'LMXJVSD'[i % 7]}
              </span>
            ))}
            {months.map((first, index) => (
              <Fragment key={first}>
                <button
                  className={`year-month ${today.startsWith(first.slice(0, 7)) ? 'is-current' : ''}`}
                  style={{ gridArea: `${index + 2} / 1` }}
                  aria-label={`Ver ${monthName(first)}`}
                  onClick={() => onOpen('month', first)}
                >
                  {monthShort(first)}
                </button>
                {monthDays(first).map((day, i) => dayButton(day, { gridArea: `${index + 2} / ${i + weekdayOf(first) + 2}` }))}
              </Fragment>
            ))}
          </>
        )}
      {selection.size > 0 && (
        <div className="selection" role="status">
          <span><b>{selection.size}</b> {selection.size === 1 ? 'día' : 'días'}</span>
          <button onClick={() => setSelection(new Set())}>Quitar</button>
          <button className="selection-open" onClick={openSelection}>Ver juntos</button>
        </div>
      )}
      {picked && yearOf(picked.day) === year && (
        <DayPopover
          key={picked.day}
          {...picked}
          events={byDay.get(picked.day) ?? []}
          // Los conciertos ya están entre los eventos.
          media={media.filter((item) => item.finishedOn === picked.day && item.kind !== 'concert')}
          categories={categories}
          onEdit={onEdit}
          onNew={() => onNew(picked.day)}
          onWeek={() => onOpen('week', picked.day)}
          // El aviso de cierre llega tarde: si ya se ha pulsado otro día, no lo cierra.
          onClose={() => setPicked((current) => (current?.day === picked.day ? null : current))}
        />
      )}
    </div>
  )
}
