import { useEffect } from 'react'
import type { Metric, Report } from '../domain/analyze'
import { AssistantBadge } from './AssistantBadge'
import { BrandChip } from './BrandLegend'
import { CoverageNotice } from './CoverageNotice'
import { ALL_ASSISTANTS, type Column, type ColumnGroup, columnLabel } from './columns'
import { COLORS, formatCoverage, formatRate, METRIC_LABELS, RATE_RAMP, rampStep } from './theme'

type Props = {
  report: Report
  groups: ColumnGroup[]
  metric: Metric
  selectedKey: string | null
  onSelect: (key: string) => void
  focus: string | null
  onFocus: (brand: string) => void
}

/** Heatmap: one row per brand, one column per assistant × week. A click opens the detail. */
export function PresenceMatrix(props: Props) {
  const { report, groups, metric, selectedKey, onSelect, focus, onFocus } = props
  // Keep the selected column visible when the detail panel narrows the matrix.
  useEffect(() => {
    if (!selectedKey) return
    document
      .querySelector(`[data-column="${selectedKey}"]`)
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [selectedKey])

  const metricName = METRIC_LABELS[metric].toLowerCase()
  const tracked = report.brands[0]
  // An empty spacer column separates the groups (tiles keep their own rounded shape).
  const columns = groups.flatMap((g, gi) =>
    g.columns.map((column, i) => ({ column, gapBefore: gi > 0 && i === 0 })),
  )

  return (
    <section className="section">
      <h2>Taux de {metricName} par marque, assistant et semaine</h2>
      <div className="section-sub">
        <RampLegend />
        {metric === 'presence' && (
          <span className="muted cite-legend">
            <span className="cite-swatch" aria-hidden="true" /> part citée en source
          </span>
        )}
        <span className="muted">
          Clic sur une colonne : détail · sur une marque : mise en avant
        </span>
      </div>

      <div className="matrix-scroll">
        <table
          className="matrix"
          // Fill the width, but never stretch a tile beyond ~110 px (e.g. a single week).
          style={{ width: `min(100%, ${columns.length * 110 + 180}px)` }}
        >
          <thead>
            <tr>
              <th rowSpan={2} scope="col" className="matrix-corner">
                Marque
              </th>
              {groups.map((g, i) => [
                i > 0 && <th key={`gap-${g.assistant}`} className="group-gap" />,
                <th
                  key={g.assistant}
                  colSpan={g.columns.length}
                  scope="colgroup"
                  className="group-head"
                >
                  {g.assistant === ALL_ASSISTANTS ? (
                    columnLabel(g.assistant)
                  ) : (
                    <AssistantBadge assistant={g.assistant} />
                  )}
                </th>,
              ])}
            </tr>
            <tr>
              {columns.map(({ column, gapBefore }) => [
                gapBefore && <th key={`gap-${column.key}`} className="group-gap" />,
                <th
                  key={column.key}
                  scope="col"
                  data-column={column.key}
                  className={cellClass(column.key === selectedKey)}
                >
                  <button
                    type="button"
                    title={coverageTitle(column)}
                    onClick={() => onSelect(column.key)}
                  >
                    <WeekHeader column={column} />
                  </button>
                </th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {report.brands.map((brand) => (
              <tr
                key={brand}
                className={
                  [brand === tracked && 'is-tracked', focus && focus !== brand && 'is-dimmed']
                    .filter(Boolean)
                    .join(' ') || undefined
                }
              >
                <th scope="row">
                  <button
                    type="button"
                    className="row-head"
                    aria-pressed={focus === brand}
                    title="Mettre en avant cette marque"
                    onClick={() => onFocus(brand)}
                  >
                    <BrandChip brands={report.brands} brand={brand} /> {brand}
                  </button>
                </th>
                {columns.map(({ column, gapBefore }) => [
                  gapBefore && <td key={`gap-${column.key}`} className="group-gap" />,
                  <RateCell
                    key={column.key}
                    brand={brand}
                    column={column}
                    metric={metric}
                    className={cellClass(column.key === selectedKey)}
                    onSelect={onSelect}
                  />,
                ])}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <CoverageNotice report={report} />
    </section>
  )
}

const cellClass = (selected: boolean) => (selected ? 'is-selected' : undefined)

const coverageTitle = (column: Column) => {
  const missing = column.expected - column.valid
  return `${column.week.label} : ${formatCoverage(column.valid, column.expected)} réponses valides${missing ? ` (${missing} sans réponse valide)` : ''}`
}

/** Week number, then valid / expected responses in grey, only when some are missing. */
function WeekHeader({ column }: { column: Column }) {
  const [weekNumber] = column.week.label.split(' · ')
  const complete = column.valid === column.expected
  return (
    <>
      <span className="week-number">{weekNumber}</span>
      <span className={complete ? 'coverage-count is-empty' : 'coverage-count'}>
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
        {metric === 'presence' && stats.rates.citation !== null && stats.rates.citation > 0 && (
          <span
            className="cite-bar"
            style={{ width: `${Math.round(stats.rates.citation * 100)}%` }}
            aria-hidden="true"
          />
        )}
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
