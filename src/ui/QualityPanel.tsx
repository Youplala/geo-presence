import type { QualityReport } from '../domain/analyze'
import { assistantLabel } from './theme'

/** Counters of every data quality signal; each one expands into the list of identifiers. */
export function QualityPanel({ quality: q }: { quality: QualityReport }) {
  const items = [
    {
      label: 'Doublons',
      ids: q.duplicates.flatMap((d) => d.ignoredIds.map((id) => `${id} (doublon de ${d.keptId})`)),
    },
    {
      label: 'Conflits',
      ids: q.conflicts.flatMap((c) =>
        c.ignoredIds.map((id) => `${id} ignoré, ${c.keptId} conservé`),
      ),
    },
    { label: 'Collectes en échec', ids: q.failed.map((f) => `${f.id} : ${f.error}`) },
    { label: 'Réponses vides', ids: q.empty },
    {
      label: 'Réponses manquantes',
      ids: q.missing.map((m) => `${assistantLabel(m.assistant)} · ${m.week} · ${m.questionId}`),
    },
    { label: 'Hors configuration', ids: q.rejected.map((r) => `${r.id} : ${r.reason}`) },
  ]

  return (
    <section>
      <h2>Qualité des données</h2>
      <p>
        <strong className="big-number">{q.records}</strong> enregistrements lus
      </p>
      <ul className="quality">
        {items.map(({ label, ids }) => (
          <li key={label}>
            <details>
              <summary>
                {label}
                <span className={ids.length > 0 ? 'count is-warn' : 'count'}>{ids.length}</span>
              </summary>
              {ids.length > 0 ? (
                <ul className="ids">
                  {ids.map((id) => (
                    <li key={id}>{id}</li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Aucun signalement.</p>
              )}
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}
