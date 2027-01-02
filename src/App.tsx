import { useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  addDays,
  dayOf,
  dayShort,
  diffDays,
  makeKey,
  monthName,
  monthOf,
  shift,
  shiftDays,
  startOfWeek,
  toTime,
  weekDays,
  yearOf,
} from './dates.ts'
import { concertEvents, concertOf, CONCERTS } from './concerts.ts'
import { useIsPhone, useNow, useStored } from './hooks.ts'
import { endDemo, isDemo } from './store/demo.ts'
import { supabase } from './store/supabase.ts'
import type { CalendarEvent, DateKey, MediaItem, View } from './types.ts'
import { Badge } from './ui/Badge.tsx'
import { CategoryBar } from './ui/Categories.tsx'
import { EventDialog } from './ui/EventDialog.tsx'
import { LifeButton, LifeDialog } from './ui/Life.tsx'
import { MediaDialog } from './ui/MediaDialog.tsx'
import { MonthView } from './ui/MonthView.tsx'
import { Shelf } from './ui/Shelf.tsx'
import { ThemeButton } from './ui/Theme.tsx'
import { WeekView } from './ui/WeekView.tsx'
import { YearView } from './ui/YearView.tsx'
import { useData } from './useData.ts'
import { expandYearly, originalOf } from './yearly.ts'

const VIEWS: { id: View; label: string; key: string }[] = [
  { id: 'week', label: 'Semana', key: 's' },
  { id: 'month', label: 'Mes', key: 'm' },
  { id: 'year', label: 'Año', key: 'a' },
]
const depth = (view: View) => VIEWS.findIndex(({ id }) => id === view)

type Motion = 'in' | 'out' | 'next' | 'prev'

/** Cambia la vista con una transición de zoom o de desplazamiento. */
function animate(motion: Motion, update: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update()
  document.documentElement.dataset.motion = motion
  document.startViewTransition(() => flushSync(update))
}

export type OpenDay = (view: View, date: DateKey) => void
export type NewEvent = (date: DateKey, minutes?: number) => void

type Props = { user: { email: string; avatar: string | null; birthdate: DateKey | null } | null }

export function App({ user }: Props) {
  const { today, minutes } = useNow()
  const isPhone = useIsPhone()
  const [view, setView] = useStored<View>('view', 'month')
  const [hidden, setHidden] = useStored<string[]>('hidden', [])
  const [lastCategory, setLastCategory] = useStored<string | null>('lastCategory', null)
  const [cursor, setCursor] = useState(today)
  const [shelfOpen, setShelfOpen] = useState(false)
  const [lifeOpen, setLifeOpen] = useState(false)
  const [localBirthdate, setLocalBirthdate] = useStored<DateKey | null>(isDemo ? 'demo:birthdate' : 'birthdate', null)
  const [editing, setEditing] = useState<{ event: CalendarEvent; isNew: boolean } | null>(null)
  const [concert, setConcert] = useState<MediaItem | null>(null)
  // Días elegidos en la vista anual; null = la semana del cursor.
  const [picked, setPicked] = useState<DateKey[] | null>(null)
  const year = yearOf(cursor)
  const lastPicked = picked?.at(-1) ?? ''
  const yearEnd = makeKey(year + 1, 1, 31)
  // Con margen: la primera y la última semana asoman a los años vecinos.
  const from = makeKey(year - 1, 12, 1)
  const to = lastPicked > yearEnd ? lastPicked : yearEnd
  const data = useData(from, to)

  const events = useMemo(
    () => [
      ...expandYearly(data.events, from, to),
      ...concertEvents(data.media),
    ].filter((event) => !event.categoryId || !hidden.includes(event.categoryId)),
    [data.events, data.media, hidden, from, to],
  )
  // Ocultar los conciertos quita también sus pósters del mes; la estantería no cambia.
  const media = useMemo(
    () => (hidden.includes(CONCERTS.id) ? data.media.filter((item) => item.kind !== 'concert') : data.media),
    [data.media, hidden],
  )
  const categories = useMemo(() => [...data.categories, CONCERTS], [data.categories])

  const open: OpenDay = (next, date) => {
    if (next === view && date === cursor && !picked) return
    const motion = next === view ? (date > cursor ? 'next' : 'prev') : depth(next) < depth(view) ? 'in' : 'out'
    animate(motion, () => {
      setView(next)
      setCursor(date)
      setPicked(null)
    })
  }
  const openDays = (days: DateKey[], motion: Motion = 'in') =>
    animate(motion, () => {
      setView('week')
      setCursor(days[0])
      setPicked(days)
    })
  const move = (step: 1 | -1) =>
    picked ? openDays(shiftDays(picked, step), step > 0 ? 'next' : 'prev') : open(view, shift(cursor, view, step))

  // Con cuenta va en el perfil del usuario, para tenerla en todos los dispositivos.
  async function saveBirthdate(birthdate: DateKey) {
    if (!supabase) return setLocalBirthdate(birthdate)
    const { error } = await supabase.auth.updateUser({ data: { birthdate } })
    if (error) throw error
  }

  const create: NewEvent = (date, start) => {
    const end = start === undefined ? 0 : start + 60
    setEditing({
      isNew: true,
      event: {
        id: crypto.randomUUID(),
        // La última usada ya viene elegida, si no se ha borrado.
        categoryId: data.categories.some(({ id }) => id === lastCategory) ? lastCategory : null,
        title: '',
        notes: '',
        startDate: date,
        endDate: end >= 1440 ? addDays(date, 1) : date,
        startTime: start === undefined ? null : toTime(start),
        endTime: start === undefined ? null : toTime(end),
        yearly: false,
      },
    })
  }
  const edit = (event: CalendarEvent) => {
    const item = concertOf(event, data.media)
    if (item) setConcert(item)
    else setEditing({ event: originalOf(event, data.events), isNew: false })
  }

  // Día en el que crear desde el botón «+»: hoy si está a la vista.
  const defaultDay = (() => {
    if (picked) return picked.includes(today) ? today : picked[0]
    if (view === 'week') return startOfWeek(today) === startOfWeek(cursor) ? today : startOfWeek(cursor)
    const size = view === 'month' ? 7 : 4
    return today.slice(0, size) === cursor.slice(0, size) ? today : cursor
  })()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return
      if ((event.target as HTMLElement).closest('input, textarea, select')) return
      const key = event.key.toLowerCase()
      if (shelfOpen) {
        if (key === 'escape') setShelfOpen(false)
        return
      }
      const target = VIEWS.find((item) => item.key === key)
      if (target) open(target.id, cursor)
      else if (key === 'arrowleft') move(-1)
      else if (key === 'arrowright') move(1)
      else if (key === 'escape' && picked) open('year', cursor)
      else if (key === 'h') open(view, today)
      else if (key === 'n') create(defaultDay)
      else if (key === 'v') setLifeOpen(true)
      else return
      event.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const days = picked ?? weekDays(cursor)
  const range = `${dayShort(days[0])} – ${dayShort(days[days.length - 1])}`
  const isLoose = diffDays(days[0], days[days.length - 1]) + 1 !== days.length
  const title = {
    week: isLoose ? [`${days.length} días`, range] : [days.length === 1 ? dayShort(days[0]) : range, year],
    month: [monthName(cursor), year],
    year: [year, null],
  }[view]
  const unit = { week: 'semana', month: 'mes', year: 'año' }[view]
  const viewProps = { cursor, today, events, categories, onOpen: open, onNew: create, onEdit: edit }

  const switcher = (
    <div className="switcher" role="group" aria-label="Vista" style={{ '--i': depth(view) } as React.CSSProperties}>
      {VIEWS.map(({ id, label, key }) => (
        <button key={id} aria-pressed={view === id} title={`${label} (${key.toUpperCase()})`} onClick={() => open(id, cursor)}>
          {label}
        </button>
      ))}
    </div>
  )
  const addButton = (
    <button className="add" onClick={() => create(defaultDay)} title="Nuevo evento (N)">
      <span aria-hidden>+</span> <span className="add-label">Evento</span>
    </button>
  )

  if (shelfOpen) {
    return <Shelf data={data} today={today} onClose={() => setShelfOpen(false)} />
  }

  return (
    <div className="app">
      {isDemo && (
        <p className="demo">
          Estás en la demo: solo se guarda en este navegador. <button onClick={endDemo}>Salir</button>
        </p>
      )}
      <header className="top">
        <h1 className={`title title-${view}`}>
          {title[0]} {title[1] && <span>{title[1]}</span>}
        </h1>
        <nav className="pager" aria-label="Moverse por el calendario">
          <button onClick={() => move(-1)} aria-label={picked ? 'Días anteriores' : `${unit} anterior`}>
            ←
          </button>
          <button onClick={() => open(view, today)} title={`Hoy, día ${dayOf(today)} (H)`}>
            Hoy
          </button>
          <button onClick={() => move(1)} aria-label={picked ? 'Días siguientes' : `${unit} siguiente`}>
            →
          </button>
        </nav>
        {!isPhone && switcher}
        <div className="top-right">
          <Badge media={data.media} today={today} onOpen={() => setShelfOpen(true)} />
          <LifeButton onOpen={() => setLifeOpen(true)} />
          <ThemeButton />
          {!isPhone && addButton}
          {user && <Account {...user} />}
        </div>
      </header>

      <CategoryBar
        data={data}
        hidden={hidden}
        onToggle={(id) => setHidden(hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id])}
      />

      {data.failed && (
        <p className="notice" role="alert">
          No se han podido cargar tus datos. <button onClick={data.reload}>Reintentar</button>
        </p>
      )}

      <main className="calendar">
        {view === 'week' && <WeekView {...viewProps} days={days} isPicked={picked !== null} minutes={minutes} />}
        {view === 'month' && <MonthView {...viewProps} key={monthOf(cursor)} media={media} />}
        {view === 'year' && <YearView {...viewProps} key={year} media={media} onOpenDays={openDays} />}
      </main>

      {isPhone && (
        <footer className="bottom">
          {switcher}
          {addButton}
        </footer>
      )}

      {lifeOpen && (
        <LifeDialog
          birthdate={user ? user.birthdate : localBirthdate}
          today={today}
          onSave={saveBirthdate}
          onClose={() => setLifeOpen(false)}
        />
      )}
      {concert && (
        <MediaDialog
          item={concert}
          kind="concert"
          defaultDate={today}
          today={today}
          data={data}
          onAdded={() => {}}
          onClose={() => setConcert(null)}
        />
      )}
      {editing && <EventDialog {...editing} data={data} onSaved={setLastCategory} onClose={() => setEditing(null)} />}
    </div>
  )
}

function Account({ email, avatar }: NonNullable<Props['user']>) {
  return (
    <>
      <button className="avatar" popoverTarget="account" aria-label="Tu cuenta">
        {avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" /> : email[0]?.toUpperCase()}
      </button>
      <div id="account" popover="auto" className="menu account">
        <p>{email}</p>
        <button onClick={() => supabase?.auth.signOut({ scope: 'local' })}>Cerrar sesión</button>
      </div>
    </>
  )
}
