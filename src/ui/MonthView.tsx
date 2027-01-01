import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, dayLong, dayOf, monthOf, monthWeeks, startOfWeek, weekdayShort } from '../dates.ts'
import { useIsPhone } from '../hooks.ts'
import { eventsByDay, layoutBars } from '../layout.ts'
import type { DateKey, MediaItem } from '../types.ts'
import { Domingo } from './Domingo.tsx'
import { Poster } from './Poster.tsx'
import { colorOf, colorStyle, type ViewProps } from './view.ts'

const HEADER = 38 // px reservados para el número del día
const LANE = 23 // px por carril, con su separación

export function MonthView({ cursor, today, events, categories, media, onOpen, onNew, onEdit }: ViewProps & { media: MediaItem[] }) {
  const isPhone = useIsPhone()
  const weeks = useMemo(() => monthWeeks(cursor), [cursor])
  const body = useRef<HTMLDivElement>(null)
  const [rowHeight, setRowHeight] = useState(120)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setRowHeight(entry.contentRect.height / weeks.length))
    observer.observe(body.current!)
    return () => observer.disconnect()
  }, [weeks.length])

  const lanes = Math.max(1, Math.floor((rowHeight - HEADER) / LANE))
  const byDay = useMemo(
    () => eventsByDay(events, weeks[0][0], weeks[weeks.length - 1][6]),
    [events, weeks],
  )
  const month = monthOf(cursor)
  // Domingo se asoma el próximo domingo del mes que esté libre.
  const domingoDay = weeks
    .map((days) => days[6])
    .find(
      (day) =>
        monthOf(day) === month &&
        day >= addDays(startOfWeek(today), 6) &&
        !byDay.has(day) &&
        !media.some((item) => item.finishedOn === day),
    )

  return (
    <div className="month">
      <div className="month-head" aria-hidden>
        {weeks[0].map((day) => <span key={day}>{weekdayShort(day)}</span>)}
      </div>
      <div className="month-body" ref={body}>
        {weeks.map((days) => {
          const bars = isPhone ? [] : layoutBars(events, days)
          const overflowing = (column: number) =>
            bars.filter((bar) => bar.from <= column && bar.to >= column).some((bar) => bar.lane >= lanes)
          // Si un día no cabe entero, su último carril se cede al «+N».
          const isHidden = (bar: (typeof bars)[number]) => {
            if (bar.lane >= lanes) return true
            if (bar.lane < lanes - 1) return false
            for (let column = bar.from; column <= bar.to; column++) if (overflowing(column)) return true
            return false
          }
          return (
            <div className="month-week" key={days[0]}>
              {days.map((day, column) => {
                const list = byDay.get(day) ?? []
                const finished = media.filter((item) => item.finishedOn === day)
                const hiddenCount = bars.filter((bar) => bar.from <= column && bar.to >= column && isHidden(bar)).length
                return (
                  <div
                    key={day}
                    className={`day ${monthOf(day) === month ? '' : 'is-outside'} ${day === today ? 'is-today' : ''}`}
                    style={{ gridColumn: column + 1 }}
                  >
                    <button
                      className="day-hit"
                      aria-label={isPhone ? `${dayLong(day)}, ${list.length} eventos` : `Nuevo evento el ${dayLong(day)}`}
                      onClick={() => (isPhone ? onOpen('week', day) : onNew(day))}
                    />
                    {day === domingoDay && <Domingo peek />}
                    <DayNumber day={day} onClick={() => onOpen('week', day)} />
                    {finished.length > 0 && (
                      <span className="day-posters">
                        {finished.slice(0, 3).map((item) => <Poster key={item.id} item={item} />)}
                      </span>
                    )}
                    {isPhone && (
                      <span className="day-dots">
                        {list.slice(0, 4).map((event) => <i key={event.id} style={{ background: colorOf(event, categories) }} />)}
                      </span>
                    )}
                    {hiddenCount > 0 && (
                      <button className="more" style={{ top: HEADER + (lanes - 1) * LANE }} onClick={() => onOpen('week', day)}>
                        +{hiddenCount} más
                      </button>
                    )}
                  </div>
                )
              })}
              {bars.filter((bar) => !isHidden(bar)).map(({ event, lane, from, to, continuesBefore, continuesAfter }) => (
                <button
                  key={event.id}
                  className={`bar ${event.startTime && from === to ? 'is-timed' : ''} ${continuesBefore ? 'from-before' : ''} ${continuesAfter ? 'to-after' : ''}`}
                  style={{ ...colorStyle(event, categories), gridColumn: `${from + 1} / ${to + 2}`, top: HEADER + lane * LANE }}
                  title={event.title}
                  onClick={() => onEdit(event)}
                >
                  {event.startTime && <time>{event.startTime}</time>} {event.title}
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function DayNumber({ day, onClick }: { day: DateKey; onClick: () => void }) {
  return (
    <button className="day-number" onClick={onClick} aria-label={`Ver la semana del ${dayLong(day)}`}>
      {dayOf(day)}
    </button>
  )
}
