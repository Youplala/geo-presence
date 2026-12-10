import type { ReactNode } from 'react'

type Props = {
  label: string
  onClose: () => void
  /** modal drawers dim the page and close on a click outside; the detail drawer does not */
  modal?: boolean
  children: ReactNode
}

/** Panel sliding over the right side of the page. Escape is handled by the App. */
export function Drawer({ label, onClose, modal = false, children }: Props) {
  return (
    <>
      {modal && (
        <button type="button" className="drawer-backdrop" aria-label="Fermer" onClick={onClose} />
      )}
      <aside className="drawer" aria-label={label}>
        <button type="button" className="close" onClick={onClose} aria-label={`Fermer : ${label}`}>
          ×
        </button>
        {children}
      </aside>
    </>
  )
}
