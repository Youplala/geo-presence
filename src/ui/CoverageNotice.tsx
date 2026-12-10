import type { Report } from '../domain/analyze'
import { weeksWithDifferentQuestions } from '../domain/coverage'

/** One legend line: what "n/20" means, and which weeks compare assistants on different questions. */
export function CoverageNotice({ report }: { report: Report }) {
  const weeks = weeksWithDifferentQuestions(report).map(({ week }) => week.label.split(' · ')[0])
  const expected = report.cells[0]?.expected ?? 0
  if (report.cells.every((c) => c.valid === c.expected)) return null
  return (
    <p className="coverage-legend">
      <span className="coverage-count">19/{expected}</span> réponses valides, affiché quand il en
      manque
      {weeks.length > 0 && (
        <>
          <span aria-hidden="true">·</span>
          <strong>{weeks.join(', ')}</strong> : assistants comparés sur des questions différentes
        </>
      )}
    </p>
  )
}
