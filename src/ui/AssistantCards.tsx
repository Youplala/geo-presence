import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Metric, Report } from '../domain/analyze'
import { AssistantBadge } from './AssistantBadge'
import { BrandChip, BrandLegend, focusOpacity } from './BrandLegend'
import { percentOf, RATE_AXIS, type WeekStats, WeekTick, WeekTooltip } from './charts'
import { brandColor, COLORS, formatCoverage, formatRate, hasGaps } from './theme'

/** One card per assistant, same chart, same axis, same brand order and colors. */
type Props = {
  report: Report
  metric: Metric
  focus: string | null
  onFocus: (brand: string) => void
}

export function AssistantCards({ report, metric, focus, onFocus }: Props) {
  return (
    <section className="section">
      <h2>
        Par assistant <span className="h-sub">· même échelle 0–100 %</span>
      </h2>
      <BrandLegend brands={report.brands} focus={focus} onFocus={onFocus} />
      <div className="cards">
        {report.assistants.map((assistant) => (
          <AssistantCard
            key={assistant}
            brands={report.brands}
            weeks={report.cells.filter((c) => c.assistant === assistant)}
            assistant={assistant}
            metric={metric}
            focus={focus}
          />
        ))}
      </div>
    </section>
  )
}

type CardProps = {
  brands: string[]
  weeks: WeekStats[]
  assistant: string
  metric: Metric
  focus?: string | null
}

function AssistantCard({ brands, weeks, assistant, metric, focus }: CardProps) {
  return (
    <article className="card">
      <h3>
        <AssistantBadge assistant={assistant} />
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={weeks} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke={COLORS.grid} />
          <XAxis
            dataKey={(w: WeekStats) => w.week.start}
            interval={0}
            height={40}
            tickLine={false}
            axisLine={{ stroke: COLORS.grid }}
            tick={(p) => <WeekTick x={p.x} y={p.y} value={p.payload?.value} weeks={weeks} />}
          />
          <YAxis {...RATE_AXIS} width={44} />
          <Tooltip
            cursor={{ fill: COLORS.grid, fillOpacity: 0.5 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const stats = payload?.[0]?.payload as WeekStats | undefined
              return active && stats ? (
                <WeekTooltip stats={stats} brands={brands} metric={metric} />
              ) : null
            }}
          />
          {brands.map((brand) => (
            <Bar
              key={brand}
              name={brand}
              dataKey={(w: WeekStats) => percentOf(w, brand, metric)}
              fill={brandColor(brands, brand)}
              fillOpacity={focusOpacity(focus, brand)}
              maxBarSize={16}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <details>
        <summary>Voir les chiffres</summary>
        <RatesTable brands={brands} weeks={weeks} metric={metric} />
      </details>
    </article>
  )
}

function RatesTable({ brands, weeks, metric }: Omit<CardProps, 'assistant'>) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th scope="col">Semaine</th>
          <th scope="col">Valides</th>
          {brands.map((brand) => (
            <th key={brand} scope="col">
              <BrandChip brands={brands} brand={brand} /> {brand}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((w) => (
          <tr key={w.week.start}>
            <th scope="row">{w.week.label}</th>
            <td className={hasGaps(w.valid, w.expected) ? 'warn-text' : undefined}>
              {formatCoverage(w.valid, w.expected)}
            </td>
            {brands.map((brand) => (
              <td key={brand}>{formatRate(w.brands[brand].rates[metric])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
