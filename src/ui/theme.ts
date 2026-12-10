import type { GapCause, Metric } from '../domain/analyze'

/**
 * Single source of presentation rules, shared by every view so the app stays consistent:
 * one color per brand, one order, one number format, one way to flag questions without a valid response.
 */

/** Categorical palette (validated for color-vision deficiency, light surface), in fixed order. */
const SERIES_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2']
const OVERFLOW_COLOR = '#9c9c9c'

/** Color follows the brand's position in the configuration (tracked brand first), never its rank. */
export const brandColor = (brands: string[], brand: string) =>
  SERIES_COLORS[brands.indexOf(brand)] ?? OVERFLOW_COLOR

export const COLORS = {
  surface: '#ffffff',
  text: '#191919',
  textSecondary: '#666666',
  grid: '#e5e5e5',
  warning: '#fbb315',
  /** darker amber, readable as text on a white surface */
  warningText: '#8a5a00',
}

export const METRIC_LABELS: Record<Metric, string> = {
  presence: 'Présence',
  mention: 'Mention',
  citation: 'Citation',
}

export const METRIC_DEFINITIONS: Record<Metric, string> = {
  presence: 'La marque est nommée dans le texte ou citée en source.',
  mention: 'La marque, ou l’un de ses alias, est nommée dans le texte de la réponse.',
  citation: 'Une source de la réponse appartient au site de la marque.',
}

const ASSISTANT_LABELS: Record<string, string> = {
  chatgpt: 'ChatGPT',
  perplexity: 'Perplexity',
  gemini: 'Gemini',
}
export const assistantLabel = (assistant: string) => ASSISTANT_LABELS[assistant] ?? assistant

/** French typography: narrow no-break space before "%". */
const NARROW_NBSP = String.fromCharCode(0x202f)

/** "45 %"; "—" when there is no valid response to divide by. */
export const formatRate = (rate: number | null) =>
  rate === null ? '—' : `${Math.round(rate * 100)}${NARROW_NBSP}%`

/** "14/20": valid responses over expected responses. */
export const formatCoverage = (valid: number, expected: number) => `${valid}/${expected}`

/** Some tracked questions have no valid response in this cell (missing, failed or empty). */
export const hasGaps = (valid: number, expected: number) => valid < expected

/** Rates are always plotted on a fixed 0–100 % axis so that charts stay comparable. */
export const RATE_DOMAIN: [number, number] = [0, 100]
export const toPercent = (rate: number | null) => (rate === null ? null : Math.round(rate * 100))

/** Y-axis ticks shared by every rate chart. */
export const RATE_TICKS = [0, 25, 50, 75, 100]

/** Single-hue sequential blue ramp for the matrix, light to dark: 5 classes of 20 points. */
export const RATE_RAMP = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e']
export const rampStep = (rate: number) =>
  Math.min(RATE_RAMP.length - 1, Math.floor(rate * RATE_RAMP.length))

/** Why a question has no valid response, in the words of the glossary. */
export const GAP_CAUSE_LABELS: Record<GapCause, string> = {
  missing: 'absente du fichier',
  failed: 'collecte en échec',
  empty: 'réponse vide',
}
