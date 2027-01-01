import { useEffect, useRef, type ReactNode } from 'react'
import { useStored } from '../hooks.ts'

type Theme = 'light' | 'dark' | 'auto'

const icon = (children: ReactNode) => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)
const THEMES: { id: Theme; label: string; icon: ReactNode }[] = [
  {
    id: 'light',
    label: 'Claro',
    icon: icon(<><circle cx="10" cy="10" r="3.4" /><path d="M10 1.8v1.6M10 16.600v1.600M1.800 10h1.600M16.600 10h1.600M4.200 4.200l1.100 1.100M14.700 14.700l1.100 1.100M4.200 15.800l1.100-1.100M14.700 5.300l1.100-1.100" /></>),
  },
  { id: 'dark', label: 'Oscuro', icon: icon(<path d="M16.800 11.800A7.200 7.200 0 0 1 8.200 3.200a7.200 7.200 0 1 0 8.600 8.600Z" />) },
  {
    id: 'auto',
    label: 'Automático',
    icon: icon(<><circle cx="10" cy="10" r="7.2" /><path d="M10 2.800a7.200 7.200 0 0 1 0 14.400Z" fill="currentColor" /></>),
  },
]

/** El tema guardado se aplica ya en index.html, antes de pintar nada; aquí se cambia. */
export function ThemeButton() {
  const [theme, setTheme] = useStored<Theme>('theme', 'auto')
  const menu = useRef<HTMLDivElement>(null)
  const current = THEMES.find(({ id }) => id === theme) ?? THEMES[2]

  useEffect(() => {
    document.documentElement.style.colorScheme = theme === 'auto' ? '' : theme
    // Color de la barra del navegador en el móvil: hay una etiqueta por modo del sistema.
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      const mode = theme === 'auto' ? (meta.media.includes('dark') ? 'dark' : 'light') : theme
      meta.content = mode === 'dark' ? '#121417' : '#f3f5f7'
    }
  }, [theme])

  return (
    <>
      <button className="theme" popoverTarget="theme-menu" aria-label={`Tema: ${current.label}`} title={`Tema: ${current.label}`}>
        {current.icon}
      </button>
      <div id="theme-menu" ref={menu} popover="auto" className="menu theme-menu" role="group" aria-label="Tema">
        {THEMES.map(({ id, label, icon }) => (
          <button
            key={id}
            aria-pressed={id === theme}
            onClick={() => {
              setTheme(id)
              menu.current?.hidePopover()
            }}
          >
            {icon} {label}
          </button>
        ))}
      </div>
    </>
  )
}
