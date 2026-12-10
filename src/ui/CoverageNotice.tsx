import type { Report } from '../domain/analyze'
import { weeksWithDifferentQuestions } from '../domain/coverage'
import { assistantLabel } from './theme'

/**
 * Two plain sentences under the matrix: how to read "n/20", with a real example,
 * and which weeks compare assistants on different questions.
 */
export function CoverageNotice({ report }: { report: Report }) {
  const incomplete = report.cells.filter((c) => c.valid < c.expected)
  if (incomplete.length === 0) return null
  // Example: the most incomplete column that still has valid responses.
  const candidates = incomplete.some((c) => c.valid > 0)
    ? incomplete.filter((c) => c.valid > 0)
    : incomplete
  const example = candidates.reduce((a, b) => (b.valid < a.valid ? b : a))
  const missing = example.expected - example.valid
  const weeks = weeksWithDifferentQuestions(report).map(({ week }) => week.label.split(' · ')[0])

  return (
    <div className="coverage-notes">
      <p>
        <span className="note-icon" aria-hidden="true">
          i
        </span>
        Sous une semaine, <strong>n/{example.expected}</strong> indique le nombre de réponses
        valides quand il en manque. Par exemple, {assistantLabel(example.assistant)}{' '}
        {example.week.label.split(' · ')[0]} : {example.valid}/{example.expected}, soit {missing}{' '}
        question{missing > 1 ? 's' : ''} sans réponse ; ses taux portent sur {example.valid} réponse
        {example.valid > 1 ? 's' : ''}.
      </p>
      {weeks.length > 0 && (
        <p>
          <span className="note-icon is-warn" aria-hidden="true">
            !
          </span>
          En {weeks.join(', ')}, les assistants n’ont pas répondu aux mêmes questions : comparez-les
          avec prudence.
        </p>
      )}
    </div>
  )
}
