import { useState } from 'react'
import { CATEGORY_COLORS, CONCERTS } from '../concerts.ts'
import { colorVar, type Category } from '../types.ts'
import type { Data } from '../useData.ts'
import { DeleteButton, Dialog, useSubmit } from './Dialog.tsx'
import { Signature } from './Signature.tsx'

const LABELS: Record<string, string> = {
  coral: 'Coral', orange: 'Naranja', yellow: 'Amarillo', lime: 'Lima', green: 'Verde',
  teal: 'Turquesa', sky: 'Celeste', blue: 'Azul', pink: 'Rosa',
}

type FormProps = { data: Data; category?: Category; onDone: (category?: Category) => void }

/** Nombre, color y listo. El primer color libre ya viene elegido. */
export function CategoryForm({ data, category, onDone }: FormProps) {
  const [name, setName] = useState(category?.name ?? '')
  const [color, setColor] = useState(
    category?.color ??
      CATEGORY_COLORS.find((option) => !data.categories.some((other) => other.color === option)) ??
      CATEGORY_COLORS[data.categories.length % CATEGORY_COLORS.length],
  )
  const { busy, error, run, submit } = useSubmit(() => {})

  return (
    <form
      className="category-form"
      onSubmit={submit(async () => {
        const saved = { id: category?.id ?? crypto.randomUUID(), name: name.trim(), color }
        if (!saved.name) return
        // Si ya existe con ese nombre, se reutiliza en vez de duplicarla.
        const same = data.categories.find((other) => other.name.toLowerCase() === saved.name.toLowerCase())
        if (!category && same) return onDone(same)
        await data.saveCategory(saved)
        onDone(saved)
      })}
    >
      <input
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Nombre de la categoría"
        aria-label="Nombre de la categoría"
        maxLength={40}
        required
      />
      <div className="swatches" role="radiogroup" aria-label="Color">
        {CATEGORY_COLORS.map((option) => (
          <label key={option} style={{ background: colorVar(option) }} title={LABELS[option]}>
            <input
              type="radio"
              name="color"
              checked={color === option}
              onChange={() => setColor(option)}
              aria-label={LABELS[option]}
            />
          </label>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        {category && (
          <DeleteButton
            disabled={busy}
            onDelete={() =>
              run(async () => {
                await data.deleteCategory(category.id)
                onDone()
              })
            }
          />
        )}
        <button type="button" onClick={() => onDone()}>Cancelar</button>
        <button className="primary" disabled={busy}>{category ? 'Guardar' : 'Crear'}</button>
      </div>
    </form>
  )
}

type BarProps = { data: Data; hidden: string[]; onToggle: (id: string) => void }

export function CategoryBar({ data, hidden, onToggle }: BarProps) {
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const close = () => setEditing(null)
  // Conciertos es fija: aparece con el primero y solo se puede ocultar.
  const categories = data.media.some((item) => item.kind === 'concert') ? [...data.categories, CONCERTS] : data.categories
  return (
    <div className="categories" role="group" aria-label="Categorías">
      {categories.map((category) => (
        <span key={category.id} className="chip" style={{ '--c': colorVar(category.color) } as React.CSSProperties}>
          <button
            aria-pressed={!hidden.includes(category.id)}
            title={hidden.includes(category.id) ? 'Mostrar' : 'Ocultar'}
            onClick={() => onToggle(category.id)}
          >
            <i /> {category.name}
          </button>
          {category !== CONCERTS && (
            <button className="chip-edit" aria-label={`Editar ${category.name}`} onClick={() => setEditing(category)}>
              ⋯
            </button>
          )}
        </span>
      ))}
      <button className="chip-new" onClick={() => setEditing('new')}>+ Categoría</button>
      <Signature />
      {editing && (
        <Dialog label={editing === 'new' ? 'Nueva categoría' : 'Editar categoría'} className="small" onClose={close}>
          <CategoryForm data={data} category={editing === 'new' ? undefined : editing} onDone={close} />
        </Dialog>
      )}
    </div>
  )
}
