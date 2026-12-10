import type { BrandStats, Metric } from '../domain/analyze'
import type { CalendarWeek } from '../domain/week'
import { BrandChip } from './BrandLegend'
import {
  COLORS,
  formatCoverage,
  formatRate,
  hasGaps,
  RATE_DOMAIN,
  RATE_TICKS,
  toPercent,
} from './theme'

/** What the week charts plot: a Cell (one assistant) and a CombinedWeek both have this shape. */
export type WeekStats = {
  week: CalendarWeek
  valid: number
  expected: number
  brands: Record<string, BrandStats>
}

/** Value plotted for a brand, on the 0–100 scale of the axis. */
export const percentOf = (stats: WeekStats, brand: string, metric: Metric) =>
  toPercent(stats.brands[brand].rates[metric])

/** Same fixed 0–100 % y-axis on every chart, so heights compare across charts. */
export const RATE_AXIS = {
  domain: RATE_DOMAIN,
  ticks: RATE_TICKS,
  tickFormatter: (percent: number) => formatRate(percent / 100),
  tick: { fontSize: 11, fill: COLORS.textSecondary },
  axisLine: false,
  tickLine: false,
}

/**
 * X-axis tick for a week: its label, then an amber "−n" pill when n questions
 * have no valid response (same pill as in the matrix).
 */
export function WeekTick(props: {
  x: unknown
  y: unknown
  value: unknown
  weeks: WeekStats[]
  showLabel?: boolean
}) {
  const { weeks, showLabel = true } = props
  const stats = weeks.find((w) => w.week.start === props.value)
  if (!stats) return null
  const gaps = hasGaps(stats.valid, stats.expected)
  return (
    <g transform={`translate(${Number(props.x)},${Number(props.y)})`}>
      {showLabel && (
        <text y={14} textAnchor="middle" fontSize={12} fill={COLORS.text}>
          {stats.week.label}
        </text>
      )}
      {gaps && (
        <g transform={`translate(0,${showLabel ? 20 : -20})`}>
          <title>{`${formatCoverage(stats.valid, stats.expected)} réponses valides`}</title>
          <rect x={-13} width={26} height={15} rx={7.5} fill={COLORS.warning} />
          <text y={11} textAnchor="middle" fontSize={10} fontWeight={700} fill="#3d2a00">
            {`−${stats.expected - stats.valid}`}
          </text>
        </g>
      )}
    </g>
  )
}

/** Hover card for a week: every brand's rate, with its count over the valid responses. */
export function WeekTooltip(props: { stats: WeekStats; brands: string[]; metric: Metric }) {
  const { stats, brands, metric } = props
  return (
    <div className="tooltip">
      <p className="tooltip-head">
        <strong>{stats.week.label}</strong>
        <span className={hasGaps(stats.valid, stats.expected) ? 'warn-text' : 'muted'}>
          {formatCoverage(stats.valid, stats.expected)} réponses valides
        </span>
      </p>
      <table>
        <tbody>
          {brands.map((brand) => (
            <tr key={brand}>
              <th scope="row">
                <BrandChip brands={brands} brand={brand} /> {brand}
              </th>
              <td>
                <strong>{formatRate(stats.brands[brand].rates[metric])}</strong>
              </td>
              <td className="muted">
                {stats.brands[brand].counts[metric]}/{stats.valid}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
