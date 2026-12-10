import type { Located, QualityReport, Report } from '../domain/analyze'
import { assistantLabel } from './theme'

const where = (l: Located) =>
  `${assistantLabel(l.assistant)} · ${l.week.split(' · ')[0]} · ${l.questionId}`

type Row = {
  label: string
  count: number
  /** what happened to these records, in one short sentence */
  effect: string
  lines: string[]
}

/** Data quality in plain words: a funnel from records read to valid responses, then each issue. */
export function QualityPanel({ report }: { report: Report }) {
  const q: QualityReport = report.quality
  const ignored = (list: { ignoredIds: string[] }[]) =>
    list.reduce((n, d) => n + d.ignoredIds.length, 0)
  const distinct = q.records - ignored(q.duplicates) - ignored(q.conflicts) - q.rejected.length
  const valid = distinct - q.failed.length - q.empty.length
  const expected = report.cells.reduce((n, c) => n + c.expected, 0)

  const rows: Row[] = [
    {
      label: 'Doublons',
      count: ignored(q.duplicates),
      effect: 'Enregistrés deux fois à l’identique : comptés une seule fois.',
      lines: q.duplicates.flatMap((d) => d.ignoredIds.map((id) => `${id} = ${d.keptId}`)),
    },
    {
      label: 'Conflits',
      count: ignored(q.conflicts),
      effect: 'Même réponse, contenus différents : la version valide la plus ancienne est gardée.',
      lines: q.conflicts.flatMap((c) =>
        c.ignoredIds.map((id) => `${id} écarté, ${c.keptId} gardé`),
      ),
    },
    {
      label: 'Collectes en échec',
      count: q.failed.length,
      effect: 'L’assistant n’a pas répondu : exclues du calcul.',
      lines: q.failed.map((f) => `${where(f)} : ${f.error}`),
    },
    {
      label: 'Réponses vides',
      count: q.empty.length,
      effect: 'Réponse sans texte : exclue du calcul.',
      lines: q.empty.map((e) => where(e)),
    },
    {
      label: 'Réponses manquantes',
      count: q.missing.length,
      effect: 'Absentes du fichier : rien à compter.',
      lines: q.missing.map((m) => where(m)),
    },
    {
      label: 'Hors configuration',
      count: q.rejected.length,
      effect: 'Assistant, question ou date inconnus : écartés.',
      lines: q.rejected.map((r) => `${r.id} : ${r.reason}`),
    },
  ]
  const issues = rows.filter((r) => r.count > 0)
  const clean = rows.filter((r) => r.count === 0)

  return (
    <div className="panel-stack quality-panel">
      <h2>Qualité des données</h2>

      <ol className="funnel">
        <li>
          <strong>{q.records}</strong>
          <span>enregistrements lus</span>
        </li>
        <li>
          <strong>{distinct}</strong>
          <span>réponses distinctes</span>
        </li>
        <li className="is-final">
          <strong>
            {valid}
            <small>/{expected}</small>
          </strong>
          <span>valides, utilisées dans les taux</span>
        </li>
      </ol>

      {issues.length > 0 && (
        <ul className="issues">
          {issues.map((row) => (
            <li key={row.label}>
              <details>
                <summary>
                  <span className="issue-count">{row.count}</span>
                  <span>
                    <strong>{row.label}</strong>
                    <span className="muted issue-effect">{row.effect}</span>
                  </span>
                </summary>
                <ul className="issue-lines">
                  {row.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}

      {clean.length > 0 && (
        <p className="muted">
          ✓ Aucun signalement : {clean.map((r) => r.label.toLowerCase()).join(', ')}.
        </p>
      )}
    </div>
  )
}
