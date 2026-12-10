import { ASSISTANT_COLORS, ASSISTANT_LOGOS } from './assistantLogos'
import { assistantLabel, COLORS } from './theme'

/**
 * Round badge with the assistant's logo in its official color, then its name.
 * Falls back to the initial for an unknown assistant.
 */
export function AssistantBadge({
  assistant,
  showName = true,
}: {
  assistant: string
  showName?: boolean
}) {
  const label = assistantLabel(assistant)
  const logo = ASSISTANT_LOGOS[assistant]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span
        aria-hidden="true"
        style={{
          display: 'inline-grid',
          placeItems: 'center',
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: COLORS.surface,
          border: `1px solid ${COLORS.grid}`,
          color: ASSISTANT_COLORS[assistant] ?? COLORS.textSecondary,
          fontSize: 11,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {logo ? (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={logo} />
          </svg>
        ) : (
          label.charAt(0).toUpperCase()
        )}
      </span>
      {showName ? (
        <span style={{ color: COLORS.text }}>{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  )
}
