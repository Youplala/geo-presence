import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Metric, Report } from '../domain/analyze'
import { BrandLegend, focusOpacity } from './BrandLegend'
import { percentOf, RATE_AXIS, type WeekStats, WeekTick, WeekTooltip } from './charts'
import { brandColor, COLORS, formatRate, METRIC_LABELS } from './theme'

/** Same padding on both x-axes so the coverage counts sit above their week. */
const X_PADDING = { left: 32, right: 32 }

/** Combined rate of the selected metric, week by week: one line per brand. */
type Props = {
  report: Report
  metric: Metric
  focus: string | null
  onFocus: (brand: string) => void
}

export function TrendChart({ report, metric, focus, onFocus }: Props) {
  const { brands, combined } = report
  const tracked = brands[0]
  // Competitors first, so that the tracked (or highlighted) brand is drawn on top.
  const top = focus ?? tracked
  const drawOrder = [...brands.filter((b) => b !== top), top]

  return (
    <section className="section">
      <h2>
        Évolution{' '}
        <span className="h-sub">· taux combiné de {METRIC_LABELS[metric].toLowerCase()}</span>
      </h2>
      {combined.length < 2 ? (
        <p className="muted chart-placeholder">
          L’évolution s’affiche à partir de deux semaines de données.
        </p>
      ) : (
        <>
          <BrandLegend brands={brands} focus={focus} onFocus={onFocus} />
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={combined} margin={{ top: 24, right: 56, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={COLORS.grid} />
              <XAxis
                dataKey={(w: WeekStats) => w.week.label}
                interval={0}
                padding={X_PADDING}
                tick={{ fontSize: 12, fill: COLORS.text }}
                tickLine={false}
                axisLine={{ stroke: COLORS.grid }}
              />
              <XAxis
                xAxisId="coverage"
                orientation="top"
                dataKey={(w: WeekStats) => w.week.start}
                interval={0}
                padding={X_PADDING}
                height={1}
                tickLine={false}
                axisLine={false}
                tick={(p) => (
                  <WeekTick
                    x={p.x}
                    y={p.y}
                    value={p.payload?.value}
                    weeks={combined}
                    showLabel={false}
                  />
                )}
              />
              <YAxis {...RATE_AXIS} width={44} />
              <Tooltip
                cursor={{ stroke: COLORS.textSecondary, strokeWidth: 1 }}
                isAnimationActive={false}
                content={({ active, payload }) => {
                  const stats = payload?.[0]?.payload as WeekStats | undefined
                  return active && stats ? (
                    <WeekTooltip stats={stats} brands={brands} metric={metric} />
                  ) : null
                }}
              />
              {drawOrder.map((brand) => (
                <Line
                  key={brand}
                  name={brand}
                  dataKey={(w: WeekStats) => percentOf(w, brand, metric)}
                  stroke={brandColor(brands, brand)}
                  strokeOpacity={focusOpacity(focus, brand)}
                  strokeWidth={brand === tracked ? 3.5 : 2}
                  dot={
                    brand === tracked
                      ? endLabelDot(combined.length - 1, brandColor(brands, brand))
                      : { r: 3, fill: brandColor(brands, brand), strokeWidth: 0 }
                  }
                  activeDot={{ r: 5, stroke: COLORS.surface, strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </section>
  )
}

type DotProps = { cx?: number; cy?: number; index?: number; value?: unknown }

/** Dot of the tracked brand; the last one also writes its value at the end of the line. */
function endLabelDot(lastIndex: number, color: string) {
  return ({ cx, cy, index, value }: DotProps) => {
    if (cx === undefined || cy === undefined || typeof value !== 'number') {
      return <g key={`dot-${index}`} />
    }
    return (
      <g key={`dot-${index}`}>
        <circle cx={cx} cy={cy} r={4} fill={color} stroke={COLORS.surface} strokeWidth={2} />
        {index === lastIndex && (
          <text x={cx + 10} y={cy} dy="0.35em" fontSize={12} fontWeight={700} fill={COLORS.text}>
            {formatRate(value / 100)}
          </text>
        )}
      </g>
    )
  }
}
