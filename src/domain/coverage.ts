import type { Cell, Report } from './analyze'
import type { CalendarWeek } from './week'

/**
 * Weeks where the assistants are not computed on the same set of questions
 * (compared by question, not by count), with the cells that have questions without a valid response.
 */
export function weeksWithDifferentQuestions(
  report: Report,
): { week: CalendarWeek; cells: Cell[] }[] {
  return report.weeks.flatMap((week) => {
    const cells = report.cells.filter((c) => c.week.start === week.start)
    const signature = (c: Cell) => c.gaps.map((g) => g.questionId).join(',')
    if (new Set(cells.map(signature)).size <= 1) return []
    return [{ week, cells: cells.filter((c) => c.gaps.length > 0) }]
  })
}
