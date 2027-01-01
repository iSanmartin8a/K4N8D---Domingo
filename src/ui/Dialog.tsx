import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'

type Props = { label: string; className?: string; onClose: () => void; children: ReactNode }

export function Dialog({ label, className = '', onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (dialog.open) return
    dialog.showModal()
    // El navegador enfoca lo primero que encuentra; si no es un campo de texto, estorba.
    if (!document.activeElement?.matches('input:not([type=date]), textarea')) dialog.focus()
  }, [])
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className={`dialog ${className}`}
      aria-label={label}
      onClose={(event) => event.target === event.currentTarget && onClose()}
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}

export const CloseButton = ({ onClose }: { onClose: () => void }) => (
  <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar">
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  </button>
)

/** Ejecuta una acción de guardado: bloquea el formulario y enseña el fallo. */
export function useSubmit(onDone: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await action()
      onDone()
    } catch (cause) {
      console.error(cause)
      setError('No se ha podido guardar. Comprueba la conexión e inténtalo otra vez.')
    } finally {
      setBusy(false)
    }
  }
  const submit = (action: () => Promise<void>) => (event: FormEvent) => {
    event.preventDefault()
    event.stopPropagation()
    void run(action)
  }
  return { busy, error, run, submit }
}

/** Pide confirmación en el propio botón: se llena de rojo y, si no se pulsa, vuelve solo. */
export function DeleteButton({ onDelete, disabled }: { onDelete: () => void; disabled: boolean }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed || disabled) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed, disabled])
  return (
    <button
      type="button"
      className={`delete ${armed ? 'is-armed' : ''}`}
      disabled={disabled}
      aria-label={armed ? '¿Seguro? Borrar' : 'Borrar'}
      onClick={() => (armed ? onDelete() : setArmed(true))}
      onBlur={() => setArmed(false)}
    >
      <span className="delete-ask" aria-hidden><span>¿Seguro?</span></span>
      Borrar
    </button>
  )
}
