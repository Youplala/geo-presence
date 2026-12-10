import type { Report } from '../domain/analyze'
import { weeksWithDifferentQuestions } from '../domain/coverage'

/** One legend line: what the pill means, and which weeks compare assistants on different questions. */
export function CoverageNotice({ report }: { report: Report }) {
  const weeks = weeksWithDifferentQuestions(report).map(({ week }) => week.label.split(' · ')[0])
  return (
    <p className="coverage-legend">
      <span className="missing-pill">−n</span> questions sans réponse valide
      {weeks.length > 0 && (
        <>
          <span className="dot" aria-hidden="true">
            ·
          </span>
          <strong>{weeks.join(', ')}</strong> : assistants comparés sur des questions différentes
        </>
      )}
    </p>
  )
}
