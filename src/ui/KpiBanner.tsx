import type { Metric, Report } from '../domain/analyze'
import { AssistantBadge } from './AssistantBadge'
import { BrandChip } from './BrandLegend'
import { trackedSummary } from './kpis'
import { brandColor, formatRate, METRIC_LABELS } from './theme'

const pct = (value: number | null) => (value === null ? '—' : formatRate(value / 100))

/** Four cards answering "how is the tracked brand doing?" for the latest week. */
export function KpiBanner({ report, metric }: { report: Report; metric: Metric }) {
  const s = trackedSummary(report, metric)
  if (!s) return null
  const color = brandColor(report.brands, s.brand)
  const trend =
    s.deltaPoints === null ? 'flat' : s.deltaPoints > 0 ? 'up' : s.deltaPoints < 0 ? 'down' : 'flat'

  return (
    <section className="kpis" aria-label={`Chiffres clés de ${s.brand}`}>
      <article className="kpi kpi-hero">
        <header className="kpi-head">
          <span>
            <BrandChip brands={report.brands} brand={s.brand} /> {s.brand}
          </span>
          <span className="kpi-tag">
            {METRIC_LABELS[metric]} · {s.weekLabel.split(' · ')[0]}
          </span>
        </header>
        <div className="kpi-hero-body">
          <span className="kpi-value">{pct(s.ratePercent)}</span>
          {s.trend.length > 1 && <Sparkline values={s.trend} color={color} />}
        </div>
        {s.deltaPoints !== null && (
          <span className={`delta is-${trend}`}>
            {trend === 'up' ? '▲ +' : trend === 'down' ? '▼ −' : '= '}
            {Math.abs(s.deltaPoints)} pts vs {s.previousWeekLabel?.split(' · ')[0]}
          </span>
        )}
      </article>

      <article className="kpi">
        <header className="kpi-head">
          <span>Classement</span>
          <span className="kpi-tag">
            {s.rank ?? '—'}
            {s.rank === 1 ? 'er' : 'e'} / {s.brandCount}
            {s.tied && ' ex æquo'}
          </span>
        </header>
        <ul className="kpi-bars">
          {s.ranking.map((r) => (
            <MiniBar
              key={r.brand}
              label={
                <>
                  <BrandChip brands={report.brands} brand={r.brand} /> {r.brand}
                </>
              }
              percent={r.ratePercent}
              color={brandColor(report.brands, r.brand)}
              strong={r.brand === s.brand}
            />
          ))}
        </ul>
      </article>

      <article className="kpi">
        <header className="kpi-head">
          <span>Mention et citation</span>
          <span className="kpi-tag">{s.brand}</span>
        </header>
        <ul className="kpi-bars">
          <MiniBar label="Nommée dans le texte" percent={s.mentionPercent} color={color} strong />
          <MiniBar label="Site cité en source" percent={s.citationPercent} color={color} light />
        </ul>
      </article>

      <article className="kpi">
        <header className="kpi-head">
          <span>Par assistant</span>
          <span className="kpi-tag">{s.brand}</span>
        </header>
        <ul className="kpi-bars">
          {s.byAssistant.map((a) => (
            <MiniBar
              key={a.assistant}
              label={<AssistantBadge assistant={a.assistant} />}
              percent={a.ratePercent}
              color={color}
            />
          ))}
        </ul>
      </article>
    </section>
  )
}

type MiniBarProps = {
  label: React.ReactNode
  percent: number | null
  color: string
  strong?: boolean
  light?: boolean
}

/** Label, a thin bar on a 0–100 % track, and the value. */
function MiniBar({ label, percent, color, strong, light }: MiniBarProps) {
  return (
    <li className={strong ? 'mini-bar is-strong' : 'mini-bar'}>
      <span className="mini-bar-label">{label}</span>
      <span className="mini-bar-track">
        <span style={{ width: `${percent ?? 0}%`, background: color, opacity: light ? 0.45 : 1 }} />
      </span>
      <span className="mini-bar-value">{pct(percent)}</span>
    </li>
  )
}

/** Tiny line of the tracked brand over the weeks, on the same 0–100 % scale. */
function Sparkline({ values, color }: { values: (number | null)[]; color: string }) {
  const width = 120
  const height = 44
  const points = values
    .map((v, i) =>
      v === null
        ? null
        : [(i * width) / Math.max(1, values.length - 1), height - (v / 100) * height],
    )
    .filter((p): p is number[] => p !== null)
  const last = points.at(-1)
  return (
    <svg
      width={width + 6}
      height={height + 6}
      viewBox={`-3 -3 ${width + 6} ${height + 6}`}
      aria-hidden="true"
    >
      <line x1={0} x2={width} y1={height} y2={height} stroke="#e5e5e5" />
      <polyline
        points={points.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {last && <circle cx={last[0]} cy={last[1]} r={3.5} fill={color} />}
    </svg>
  )
}
