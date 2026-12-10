import type { Report } from '../domain/analyze'
import { weeksWithDifferentQuestions } from '../domain/coverage'
import { assistantLabel, formatCoverage } from './theme'

/** One line per week where the assistants are not computed on the same questions. */
export function CoverageNotice({ report }: { report: Report }) {
  const lines = weeksWithDifferentQuestions(report).map(({ week, cells }) => {
    const detail = cells
      .map((c) => `${assistantLabel(c.assistant)} ${formatCoverage(c.valid, c.expected)}`)
      .join(', ')
    return `${week.label} : les assistants ne sont pas calculés sur les mêmes questions (${detail}).`
  })

  if (lines.length === 0) return null
  return (
    <div className="notice" role="note">
      {lines.map((line) => (
        <p key={line}>
          <span aria-hidden="true">⚠ </span>
          {line}
        </p>
      ))}
    </div>
  )
}
