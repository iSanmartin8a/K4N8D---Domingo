import { useEffect, useRef, type CSSProperties } from 'react'
import { addDays, dayOf, monthShort, toTime, weekdayShort } from '../dates.ts'
import { useIsPhone } from '../hooks.ts'
import { eventsByDay, layoutBars, layoutDay } from '../layout.ts'
import type { DateKey } from '../types.ts'
import { colorStyle, type ViewProps } from './view.ts'

const HOUR = 52 // px, igual que --hour en styles.css
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

/** Los siete días de una semana, o los que se hayan elegido en la vista anual. */
type Props = ViewProps & { days: DateKey[]; isPicked: boolean; minutes: number }

export function WeekView(props: Props) {
  return useIsPhone() ? <WeekList {...props} /> : <WeekGrid {...props} />
}

function WeekGrid({ days, isPicked, today, events, categories, minutes, onNew, onEdit }: Props) {
  /** Hay días sin mostrar justo antes de este. */
  const gap = (i: number) => (i > 0 && addDays(days[i - 1], 1) !== days[i] ? 'after-gap' : '')
  const bars = layoutBars(events.filter((event) => !event.startTime), days)
  const lanes = Math.max(0, ...bars.map((bar) => bar.lane + 1))
  const scroller = useRef<HTMLDivElement>(null)
  // Con llaves: en Chrome scrollTo devuelve una promesa y React la tomaría por limpieza.
  useEffect(() => {
    scroller.current!.scrollTo({ top: 7.5 * HOUR })
  }, [])

  return (
    <div className="week" ref={scroller} style={{ '--n': days.length } as CSSProperties}>
      <div className="week-head">
        {days.map((day) => (
          <div key={day} className={`week-day ${day === today ? 'is-today' : ''}`}>
            <span>{weekdayShort(day)}{isPicked && `, ${monthShort(day)}`}</span> <b>{dayOf(day)}</b>
          </div>
        ))}
        <div className="week-allday" style={{ height: lanes * 25 + 20 }}>
          {days.map((day, i) => (
            <button
              key={day}
              className="week-allday-hit"
              style={{ gridColumn: i + 1 }}
              aria-label={`Nuevo evento de todo el día, ${weekdayShort(day)} ${dayOf(day)}`}
              onClick={() => onNew(day)}
            />
          ))}
          {bars.map(({ event, lane, from, to, continuesBefore, continuesAfter }) => (
            <button
              key={event.id}
              className={`bar ${continuesBefore ? 'from-before' : ''} ${continuesAfter ? 'to-after' : ''}`}
              style={{ ...colorStyle(event, categories), gridColumn: `${from + 1} / ${to + 2}`, top: 4 + lane * 25 }}
              title={event.title}
              onClick={() => onEdit(event)}
            >
              {event.title}
            </button>
          ))}
        </div>
      </div>

      <div className="week-hours" aria-hidden>
        {HOURS.slice(1).map((hour) => <span key={hour} style={{ top: hour * HOUR }}>{hour}</span>)}
      </div>
      <div className="week-body">
        {days.map((day, i) => (
          <div
            key={day}
            className={`week-column ${gap(i)} ${day === today ? 'is-today' : ''}`}
            onClick={(e) => {
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top
              onNew(day, Math.min(1410, Math.floor((y / HOUR) * 2) * 30))
            }}
          >
            {layoutDay(events, day).map(({ event, start, end, column, columns }) => (
              <button
                key={event.id}
                className="block"
                style={{
                  ...colorStyle(event, categories),
                  top: (start / 60) * HOUR,
                  height: Math.max(20, ((end - start) / 60) * HOUR - 2),
                  left: `${(column / columns) * 100}%`,
                  width: `calc(${100 / columns}% - 3px)`,
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  onEdit(event)
                }}
              >
                <strong>{event.title}</strong>
                {end - start >= 45 && <time>{toTime(start)} – {event.endTime}</time>}
              </button>
            ))}
            {day === today && <i className="now" style={{ top: (minutes / 60) * HOUR }} />}
          </div>
        ))}
      </div>
    </div>
  )
}

/** En el móvil siete columnas no se leen: la semana es una lista de días. */
function WeekList({ cursor, days, isPicked, today, events, categories, onNew, onEdit }: Props) {
  const byDay = eventsByDay(events, days[0], days[days.length - 1])
  const current = useRef<HTMLElement>(null)
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'start' })
  }, [cursor])

  return (
    <div className="week-list">
      {days.map((day) => {
        const list = (byDay.get(day) ?? []).sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
        return (
          <section key={day} ref={day === cursor ? current : null} className={day === today ? 'is-today' : ''}>
            <h2><b>{dayOf(day)}</b> {weekdayShort(day)}{isPicked && `, ${monthShort(day)}`}</h2>
            <div>
              {list.map((event) => (
                <button key={event.id} className="row" style={colorStyle(event, categories)} onClick={() => onEdit(event)}>
                  <strong>{event.title}</strong>
                  <time>{event.startTime ? `${event.startTime} – ${event.endTime}` : 'Todo el día'}</time>
                </button>
              ))}
              <button className="row-new" onClick={() => onNew(day)} aria-label={`Nuevo evento, ${weekdayShort(day)} ${dayOf(day)}`}>+</button>
            </div>
          </section>
        )
      })}
    </div>
  )
}
