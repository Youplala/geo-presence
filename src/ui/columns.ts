import type { BrandStats, Gap, Report } from '../domain/analyze'
import type { CalendarWeek } from '../domain/week'
import { assistantLabel } from './theme'

/** Identifier of the leading matrix group: the combined rate over all assistants. */
export const ALL_ASSISTANTS = 'all'

/** One matrix column: an assistant (or all of them) for one calendar week. */
export type Column = {
  key: string
  assistant: string
  week: CalendarWeek
  valid: number
  expected: number
  brands: Record<string, BrandStats>
  /** questions without a valid response, per assistant (one entry per assistant for "all") */
  gapsByAssistant: { assistant: string; gaps: Gap[] }[]
}

export type ColumnGroup = { assistant: string; columns: Column[] }

export const columnLabel = (assistant: string) =>
  assistant === ALL_ASSISTANTS ? 'Tous assistants' : assistantLabel(assistant)

/** "Tous assistants" first (combined rate), then one group per assistant, weeks in order. */
export function buildColumnGroups(report: Report): ColumnGroup[] {
  const combined: ColumnGroup = {
    assistant: ALL_ASSISTANTS,
    columns: report.combined.map((c) => ({
      key: `${ALL_ASSISTANTS}|${c.week.start}`,
      assistant: ALL_ASSISTANTS,
      week: c.week,
      valid: c.valid,
      expected: c.expected,
      brands: c.brands,
      gapsByAssistant: report.cells
        .filter((cell) => cell.week.start === c.week.start)
        .map((cell) => ({ assistant: cell.assistant, gaps: cell.gaps })),
    })),
  }

  const perAssistant = report.assistants.map((assistant) => ({
    assistant,
    columns: report.cells
      .filter((cell) => cell.assistant === assistant)
      .map((cell) => ({
        key: `${assistant}|${cell.week.start}`,
        assistant,
        week: cell.week,
        valid: cell.valid,
        expected: cell.expected,
        brands: cell.brands,
        gapsByAssistant: [{ assistant, gaps: cell.gaps }],
      })),
  }))

  return [combined, ...perAssistant]
}
