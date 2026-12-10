import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { METRICS, type Metric, type Report } from '../domain/analyze'
import { AssistantBadge } from './AssistantBadge'
import { BrandChip } from './BrandLegend'
import { RATE_AXIS } from './charts'
import { ALL_ASSISTANTS, type Column, columnLabel } from './columns'
import {
  brandColor,
  COLORS,
  formatCoverage,
  formatRate,
  GAP_CAUSE_LABELS,
  hasGaps,
  METRIC_LABELS,
  toPercent,
} from './theme'

type Props = {
  report: Report
  column: Column
  metric: Metric
  questionText: Record<string, string>
  onClose: () => void
}

/** Right-hand panel for the clicked column: mention vs citation, exact values, missing answers. */
export function DetailPanel({ report, column, metric, questionText, onClose }: Props) {
  return (
    <aside className="detail" aria-label="Détail de la colonne">
      <header className="detail-head">
        <h2>
          {column.assistant === ALL_ASSISTANTS ? (
            columnLabel(column.assistant)
          ) : (
            <AssistantBadge assistant={column.assistant} />
          )}{' '}
          · {column.week.label}
        </h2>
        <button type="button" className="close" onClick={onClose} aria-label="Fermer le détail">
          ×
        </button>
      </header>
      <p className="muted coverage-line">
        {hasGaps(column.valid, column.expected) && (
          <span className="missing-pill">−{column.expected - column.valid}</span>
        )}
        {formatCoverage(column.valid, column.expected)} réponses valides
      </p>

      <h3>Mention et citation par marque</h3>
      <MentionCitationChart report={report} column={column} />

      <h3>Valeurs exactes</h3>
      <ExactValues report={report} column={column} metric={metric} />

      <h3>Questions sans réponse valide</h3>
      <GapList column={column} questionText={questionText} />
    </aside>
  )
}

/** Horizontal bars on a fixed 0–100 % axis: solid = mention, light = citation. */
function MentionCitationChart({ report, column }: { report: Report; column: Column }) {
  const rows = report.brands.map((brand) => ({
    brand,
    mention: toPercent(column.brands[brand].rates.mention),
    citation: toPercent(column.brands[brand].rates.citation),
  }))
  const label = (value: unknown) => (typeof value === 'number' ? formatRate(value / 100) : '—')

  return (
    <>
      <p className="bar-key muted">
        <span className="bar-key-solid" /> Mention <span className="bar-key-light" /> Citation
      </p>
      <ResponsiveContainer width="100%" height={report.brands.length * 56 + 30}>
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 0, right: 44, bottom: 0, left: 0 }}
          barGap={2}
        >
          <CartesianGrid horizontal={false} stroke={COLORS.grid} />
          <XAxis type="number" {...RATE_AXIS} />
          <YAxis
            type="category"
            dataKey="brand"
            width={64}
            tick={{ fontSize: 12, fill: COLORS.text }}
            axisLine={false}
            tickLine={false}
          />
          <Bar
            dataKey="mention"
            name={METRIC_LABELS.mention}
            barSize={12}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          >
            {rows.map((row) => (
              <Cell key={row.brand} fill={brandColor(report.brands, row.brand)} />
            ))}
            <LabelList
              dataKey="mention"
              position="right"
              formatter={label}
              fontSize={11}
              fill={COLORS.text}
            />
          </Bar>
          <Bar
            dataKey="citation"
            name={METRIC_LABELS.citation}
            barSize={12}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          >
            {rows.map((row) => (
              <Cell key={row.brand} fill={brandColor(report.brands, row.brand)} fillOpacity={0.4} />
            ))}
            <LabelList
              dataKey="citation"
              position="right"
              formatter={label}
              fontSize={11}
              fill={COLORS.textSecondary}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </>
  )
}

/** Rate and count (responses with the event / valid responses) for the three metrics. */
function ExactValues({
  report,
  column,
  metric,
}: {
  report: Report
  column: Column
  metric: Metric
}) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th scope="col">Marque</th>
          {METRICS.map((m) => (
            <th key={m} scope="col" className={m === metric ? 'is-current' : undefined}>
              {METRIC_LABELS[m]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {report.brands.map((brand, i) => (
          <tr key={brand} className={i === 0 ? 'is-tracked' : undefined}>
            <th scope="row">
              <BrandChip brands={report.brands} brand={brand} /> {brand}
            </th>
            {METRICS.map((m) => (
              <td key={m} className={m === metric ? 'is-current' : undefined}>
                {formatRate(column.brands[brand].rates[m])}{' '}
                <span className="muted">
                  {column.brands[brand].counts[m]}/{column.valid}
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Gaps of the column, grouped by assistant when the column covers all of them. */
function GapList({
  column,
  questionText,
}: {
  column: Column
  questionText: Record<string, string>
}) {
  const withGaps = column.gapsByAssistant.filter((a) => a.gaps.length > 0)
  if (withGaps.length === 0) {
    return <p className="muted">Toutes les questions ont une réponse valide.</p>
  }
  return (
    <>
      {withGaps.map(({ assistant, gaps }) => (
        <div key={assistant} className="gaps">
          {column.assistant === ALL_ASSISTANTS && (
            <h4>
              <AssistantBadge assistant={assistant} /> ({gaps.length})
            </h4>
          )}
          <ul>
            {gaps.map((gap) => (
              <li key={gap.questionId} title={questionText[gap.questionId]}>
                <strong>{gap.questionId}</strong> : {GAP_CAUSE_LABELS[gap.cause]}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}
