import { useState } from 'react'
import { addDays, diffDays } from '../dates.ts'
import { colorVar, type CalendarEvent } from '../types.ts'
import type { Data } from '../useData.ts'
import { CategoryForm } from './Categories.tsx'
import { DeleteButton, Dialog, useSubmit } from './Dialog.tsx'

type Props = { event: CalendarEvent; isNew: boolean; data: Data; onSaved: (categoryId: string | null) => void; onClose: () => void }

export function EventDialog({ event, isNew, data, onSaved, onClose }: Props) {
  const [draft, setDraft] = useState(event)
  const [addingCategory, setAddingCategory] = useState(false)
  const { busy, error, run, submit } = useSubmit(onClose)
  const set = (changes: Partial<CalendarEvent>) => setDraft((current) => ({ ...current, ...changes }))

  const timed = draft.startTime !== null && draft.endTime !== null
  const overnight = timed && draft.startDate === draft.endDate && draft.endTime! <= draft.startTime!

  const save = async () => {
    await data.saveEvent({
      ...draft,
      title: draft.title.trim(),
      notes: draft.notes.trim(),
      endDate: overnight ? addDays(draft.endDate, 1) : draft.endDate,
    })
    onSaved(draft.categoryId)
  }

  return (
    <Dialog label={isNew ? 'Nuevo evento' : 'Editar evento'} onClose={onClose}>
      {addingCategory ? (
        <CategoryForm
          data={data}
          onDone={(created) => {
            if (created) set({ categoryId: created.id })
            setAddingCategory(false)
          }}
        />
      ) : (
        <form onSubmit={submit(save)}>
          <input
            className="big-input"
            autoFocus={isNew}
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="¿Qué tienes?"
            aria-label="Título"
            maxLength={200}
            pattern=".*\S.*"
            required
          />

          <div className="pick" role="radiogroup" aria-label="Categoría">
            <span className="pick-label">
              {data.categories.length ? 'Elige una categoría' : 'Crea tu primera categoría; luego podrás reutilizarla'}
            </span>
            {data.categories.map((category) => (
              <label key={category.id} style={{ '--c': colorVar(category.color) } as React.CSSProperties}>
                <input
                  type="radio"
                  name="category"
                  checked={draft.categoryId === category.id}
                  onChange={() => set({ categoryId: category.id })}
                  // Un segundo clic la quita.
                  onClick={() => draft.categoryId === category.id && set({ categoryId: null })}
                />
                {category.name}
              </label>
            ))}
            <button type="button" onClick={() => setAddingCategory(true)}>+ Nueva</button>
          </div>

          <div className="when">
            <label>
              Empieza
              <input
                type="date"
                required
                value={draft.startDate}
                onChange={(e) => {
                  const startDate = e.target.value
                  // Al mover el inicio se conserva la duración.
                  if (startDate) set({ startDate, endDate: addDays(startDate, diffDays(draft.startDate, draft.endDate)) })
                }}
              />
            </label>
            <label>
              Termina
              <input
                type="date"
                required
                min={draft.startDate}
                value={draft.endDate}
                onChange={(e) => e.target.value && set({ endDate: e.target.value })}
              />
            </label>
            {timed && (
              <>
                <label>
                  Desde las
                  <input type="time" required value={draft.startTime!} onChange={(e) => set({ startTime: e.target.value })} />
                </label>
                <label>
                  Hasta las
                  <input type="time" required value={draft.endTime!} onChange={(e) => set({ endTime: e.target.value })} />
                </label>
              </>
            )}
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={!timed}
              onChange={(e) =>
                set(e.target.checked ? { startTime: null, endTime: null } : { startTime: '10:00', endTime: '11:00' })
              }
            />
            Todo el día
            {overnight && <em>Termina al día siguiente</em>}
          </label>
          <label className="check">
            <input type="checkbox" checked={draft.yearly ?? false} onChange={(e) => set({ yearly: e.target.checked })} />
            Repetir cada año
            {!isNew && event.yearly && <em>Cambia en todos</em>}
          </label>

          <textarea
            value={draft.notes}
            onChange={(e) => set({ notes: e.target.value })}
            placeholder="Notas"
            aria-label="Notas"
            rows={2}
            maxLength={5000}
          />

          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            {!isNew && <DeleteButton disabled={busy} onDelete={() => run(() => data.deleteEvent(event.id))} />}
            <button type="button" onClick={onClose}>Cancelar</button>
            <button className="primary" disabled={busy}>{isNew ? 'Crear' : 'Guardar'}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
