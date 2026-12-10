import type { Metric, Report } from '../domain/analyze'
import { AssistantBadge } from './AssistantBadge'
import { BrandChip } from './BrandLegend'
import { CoverageNotice } from './CoverageNotice'
import { ALL_ASSISTANTS, type Column, type ColumnGroup, columnLabel } from './columns'
import {
  COLORS,
  formatCoverage,
  formatRate,
  hasGaps,
  METRIC_LABELS,
  RATE_RAMP,
  rampStep,
} from './theme'

type Props = {
  report: Report
  groups: ColumnGroup[]
  metric: Metric
  selectedKey: string | null
  onSelect: (key: string) => void
}

/** Heatmap: one row per brand, one column per assistant × week. A click opens the detail. */
export function PresenceMatrix({ report, groups, metric, selectedKey, onSelect }: Props) {
  const metricName = METRIC_LABELS[metric].toLowerCase()
  const tracked = report.brands[0]
  // The first column of each group gets a thicker left border.
  const columns = groups.flatMap((g) => g.columns.map((column, i) => ({ column, first: i === 0 })))

  return (
    <section className="section">
      <h2>Taux de {metricName} par marque, assistant et semaine</h2>
      <p className="muted">
        Part des réponses valides. « Tous assistants » est le taux combiné : total des réponses avec{' '}
        {metricName} ÷ total des réponses valides. Cliquez sur une colonne pour le détail.
      </p>
      <RampLegend />

      <div className="matrix-scroll">
        <table className="matrix">
          <thead>
            <tr>
              <th rowSpan={2} scope="col" className="matrix-corner">
                Marque
              </th>
              {groups.map((g) => (
                <th
                  key={g.assistant}
                  colSpan={g.columns.length}
                  scope="colgroup"
                  className="group-start"
                >
                  {g.assistant === ALL_ASSISTANTS ? (
                    columnLabel(g.assistant)
                  ) : (
                    <AssistantBadge assistant={g.assistant} />
                  )}
                </th>
              ))}
            </tr>
            <tr>
              {columns.map(({ column, first }) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cellClass(first, column.key === selectedKey)}
                >
                  <button type="button" onClick={() => onSelect(column.key)}>
                    <WeekHeader column={column} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.brands.map((brand) => (
              <tr key={brand} className={brand === tracked ? 'is-tracked' : undefined}>
                <th scope="row">
                  <BrandChip brands={report.brands} brand={brand} /> {brand}
                </th>
                {columns.map(({ column, first }) => (
                  <RateCell
                    key={column.key}
                    brand={brand}
                    column={column}
                    metric={metric}
                    className={cellClass(first, column.key === selectedKey)}
                    onSelect={onSelect}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <CoverageNotice report={report} />
    </section>
  )
}

const cellClass = (first: boolean, selected: boolean) =>
  [first && 'group-start', selected && 'is-selected'].filter(Boolean).join(' ') || undefined

/** Week number, Monday, then valid / expected responses (amber when some are missing). */
function WeekHeader({ column }: { column: Column }) {
  const [weekNumber, monday] = column.week.label.split(' · ')
  return (
    <>
      <span className="week-number">{weekNumber}</span>
      <span className="muted">{monday}</span>
      <span className={hasGaps(column.valid, column.expected) ? 'warn-text' : 'muted'}>
        {formatCoverage(column.valid, column.expected)}
      </span>
    </>
  )
}

function RateCell(props: {
  brand: string
  column: Column
  metric: Metric
  className?: string
  onSelect: (key: string) => void
}) {
  const { brand, column, metric } = props
  const stats = column.brands[brand]
  const rate = stats.rates[metric]
  const step = rate === null ? null : rampStep(rate)
  const style =
    step === null
      ? undefined
      : { background: RATE_RAMP[step], color: step >= 3 ? COLORS.surface : COLORS.text }
  const title = `${brand} · ${columnLabel(column.assistant)} · ${column.week.label} : ${stats.counts[metric]} réponses sur ${column.valid} valides`

  return (
    <td className={props.className} style={style}>
      <button
        type="button"
        className="rate"
        title={title}
        onClick={() => props.onSelect(column.key)}
      >
        {formatRate(rate)}
      </button>
    </td>
  )
}

/** Color scale of the matrix: 0 to 100 %, in steps of 20 points. */
function RampLegend() {
  return (
    <div className="ramp-legend">
      {RATE_RAMP.map((color, i) => (
        <span
          key={color}
          className="ramp-step"
          style={{ background: color, color: i >= 3 ? COLORS.surface : COLORS.text }}
        >
          {i * 20}
        </span>
      ))}
      <span className="muted">100 %</span>
      <span className="muted ramp-none">— aucune réponse valide</span>
    </div>
  )
}
