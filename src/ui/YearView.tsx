import { Fragment, useEffect, useMemo, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { dayLong, dayOf, daysBetween, daysInMonth, makeKey, monthName, monthShort, weekdayOf, yearOf } from '../dates.ts'
import { eventsByDay } from '../layout.ts'
import type { DateKey, MediaItem } from '../types.ts'
import { DayPopover } from './DayPopover.tsx'
import { colorOf, type ViewProps } from './view.ts'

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
 * caen siempre en la misma columna. En el móvil la lámina se gira (CSS).
 * Arrastrar abre un rango de días; con ⌘ o Ctrl se van sumando días sueltos.
 */
export function YearView({ cursor, today, events, categories, media, onOpen, onNew, onEdit, onOpenDays }: Props) {
  const [picked, setPicked] = useState<{ day: DateKey; anchor: HTMLElement } | null>(null)
  const year = yearOf(cursor)
  const byDay = useMemo(() => eventsByDay(events, makeKey(year, 1, 1), makeKey(year, 12, 31)), [events, year])
  const [selection, setSelection] = useState<ReadonlySet<DateKey>>(new Set())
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

  function startDrag(event: ReactPointerEvent) {
    const start = dayAt(event.clientX, event.clientY)
    if (event.button !== 0 || !event.isPrimary || !start) return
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


  return (
    <div
      className={`year ${selection.size ? 'is-selecting' : ''}`}
      onPointerDown={startDrag}
      // En Mac, Ctrl + clic abriría el menú contextual.
      onContextMenu={(event) => event.ctrlKey && event.preventDefault()}
    >
      {Array.from({ length: COLUMNS }, (_, i) => (
        <span key={i} className={`year-weekday ${i % 7 > 4 ? 'is-weekend' : ''}`} style={{ '--d': i + 2, '--m': 1 } as CSSProperties} aria-hidden>
          {'LMXJVSD'[i % 7]}
        </span>
      ))}
      {Array.from({ length: 12 }, (_, index) => {
        const month = index + 1
        const first = makeKey(year, month, 1)
        const offset = weekdayOf(first)
        return (
          <Fragment key={month}>
            <button
              className={`year-month ${today.startsWith(first.slice(0, 7)) ? 'is-current' : ''}`}
              style={{ '--d': 1, '--m': month + 1 } as CSSProperties}
              aria-label={`Ver ${monthName(first)}`}
              onClick={() => onOpen('month', first)}
            >
              {monthShort(first)}
            </button>
            {Array.from({ length: daysInMonth(year, month) }, (_, i) => {
              const day = makeKey(year, month, i + 1)
              const list = byDay.get(day) ?? []
              return (
                <button
                  key={day}
                  data-day={day}
                  tabIndex={-1}
                  className={`year-day ${weekdayOf(day) > 4 ? 'is-weekend' : ''} ${list.length ? 'is-busy' : ''} ${day === today ? 'is-today' : ''} ${selection.has(day) ? 'is-selected' : ''}`}
                  style={{
                    '--d': i + offset + 2,
                    '--m': month + 1,
                    ...(list.length && { background: fill(list.map((event) => colorOf(event, categories))) }),
                  } as CSSProperties}
                  aria-label={dayLong(day)}
                  title={[dayLong(day), ...list.map((event) => `· ${event.title}`)].join('\n')}
                  onClick={(e) => !e.metaKey && !e.ctrlKey && setPicked({ day, anchor: e.currentTarget })}
                >
                  {dayOf(day)}
                </button>
              )
            })}
          </Fragment>
        )
      })}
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
          media={media.filter((item) => item.finishedOn === picked.day)}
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
