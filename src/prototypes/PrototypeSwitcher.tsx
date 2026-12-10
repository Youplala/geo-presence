import { useEffect } from 'react'

// PROTOTYPE — throwaway. Floating bar to flip between UI variants (?variant=A|B|C).
type Props = {
  variants: { key: string; name: string }[]
  current: string
  onChange: (key: string) => void
}

export function PrototypeSwitcher({ variants, current, onChange }: Props) {
  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === current),
  )
  const go = (delta: number) =>
    onChange(variants[(index + delta + variants.length) % variants.length].key)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable]')) return
      if (event.key === 'ArrowLeft') go(-1)
      if (event.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!import.meta.env.DEV) return null
  const style = {
    position: 'fixed',
    bottom: 16,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '8px 16px',
    borderRadius: 999,
    background: '#111',
    color: '#fff',
    font: '600 14px system-ui',
    boxShadow: '0 4px 16px rgba(0,0,0,.3)',
  } as const
  const button = {
    background: 'none',
    border: 'none',
    color: '#fff',
    fontSize: 18,
    cursor: 'pointer',
  }
  return (
    <div style={style}>
      <button type="button" style={button} onClick={() => go(-1)} aria-label="Variante précédente">
        ←
      </button>
      <span>
        PROTOTYPE {variants[index].key} ({variants[index].name})
      </span>
      <button type="button" style={button} onClick={() => go(1)} aria-label="Variante suivante">
        →
      </button>
    </div>
  )
}
