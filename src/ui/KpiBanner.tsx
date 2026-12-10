import type { Metric, Report } from '../domain/analyze'
import { AssistantBadge } from './AssistantBadge'
import { trackedSummary } from './kpis'
import { brandColor, formatRate, METRIC_LABELS } from './theme'

const pct = (value: number | null) => (value === null ? '—' : formatRate(value / 100))

/** Four tiles answering "how is the tracked brand doing?" for the latest week. */
export function KpiBanner({ report, metric }: { report: Report; metric: Metric }) {
  const s = trackedSummary(report, metric)
  if (!s) return null
  const up = (s.deltaPoints ?? 0) > 0
  const down = (s.deltaPoints ?? 0) < 0
  return (
    <section className="kpis" aria-label={`Chiffres clés de ${s.brand}`}>
      <div className="kpi kpi-main" style={{ borderLeftColor: brandColor(report.brands, s.brand) }}>
        <span className="kpi-label">
          {s.brand} · {METRIC_LABELS[metric]} · {s.weekLabel}
        </span>
        <span className="kpi-value">{pct(s.ratePercent)}</span>
        {s.deltaPoints !== null && (
          <span className={up ? 'delta is-up' : down ? 'delta is-down' : 'delta'}>
            {up ? '▲' : down ? '▼' : '='} {Math.abs(s.deltaPoints)} pts vs {s.previousWeekLabel}
          </span>
        )}
      </div>
      <div className="kpi">
        <span className="kpi-label">Rang</span>
        <span className="kpi-value">
          {s.rank ?? '—'}
          <small>{s.rank === 1 ? 'er' : 'e'}</small>
        </span>
        <span className="muted">sur {s.brandCount} marques</span>
      </div>
      <div className="kpi">
        <span className="kpi-label">Mention · Citation</span>
        <span className="kpi-value">
          {pct(s.mentionPercent)} <small>·</small> {pct(s.citationPercent)}
        </span>
        <span className="muted">nommée · site cité</span>
      </div>
      <div className="kpi">
        <span className="kpi-label">Par assistant</span>
        {s.best && (
          <span className="kpi-row">
            <AssistantBadge assistant={s.best.assistant} />{' '}
            <strong>{pct(s.best.ratePercent)}</strong>
          </span>
        )}
        {s.worst && (
          <span className="kpi-row">
            <AssistantBadge assistant={s.worst.assistant} />{' '}
            <strong>{pct(s.worst.ratePercent)}</strong>
          </span>
        )}
      </div>
    </section>
  )
}
