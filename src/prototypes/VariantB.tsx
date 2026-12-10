import { type ReactNode, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Aliases, CombinedWeek, Metric, Report } from '../domain/analyze'
import { HatchDefs } from '../ui/HatchDefs'
import {
  assistantLabel,
  brandColor,
  COLORS,
  formatCoverage,
  formatRate,
  hatchId,
  isIncomplete,
  METRIC_DEFINITIONS,
  METRIC_LABELS,
  RATE_DOMAIN,
  toPercent,
} from '../ui/theme'
import type { GeoData } from '../ui/useGeoData'
import './VariantB.css'

// PROTOTYPE — throwaway. Variant B: an editorial weekly report in a single reading column.
export const name = 'Rapport éditorial'

const METRIC_ORDER: Metric[] = ['presence', 'mention', 'citation']
const RATE_TICKS = [0, 25, 50, 75, 100]
const NNBSP = String.fromCharCode(0x202f)
const MINUS = String.fromCharCode(0x2212)

const shortWeek = (label: string) => label.split(' · ')[0]
const metricWord = (metric: Metric) => METRIC_LABELS[metric].toLowerCase()

/** Difference in points between two rates, computed on the displayed (rounded) percentages. */
function formatDelta(now: number | null, before: number | null) {
  const a = toPercent(now)
  const b = toPercent(before)
  if (a === null || b === null) return null
  const d = a - b
  if (d === 0) return `stable (0${NNBSP}pt)`
  const sign = d > 0 ? '+' : MINUS
  return sign + Math.abs(d) + NNBSP + (Math.abs(d) > 1 ? 'pts' : 'pt')
}

// ---------------------------------------------------------------------------------------------
// Incomplete-week flag: one look everywhere (hollow dot + n/expected), bars are hatched.

function HollowDot({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden="true" className="vb-hollow">
      <circle cx="5" cy="5" r="3.5" fill={COLORS.surface} stroke={COLORS.text} strokeWidth="1.5" />
    </svg>
  )
}

function Coverage({ valid, expected }: { valid: number; expected: number }) {
  const incomplete = isIncomplete(valid, expected)
  return (
    <span
      className={incomplete ? 'vb-cov vb-cov-incomplete' : 'vb-cov'}
      title={
        incomplete ? 'Semaine incomplète : moins de réponses valides que de questions' : undefined
      }
    >
      {incomplete && <HollowDot />}
      {formatCoverage(valid, expected)}
    </span>
  )
}

function NoteRefs({ refs }: { refs: number[] }) {
  if (refs.length === 0) return null
  return (
    <sup className="vb-ref">
      {refs.map((n, i) => (
        <span key={n}>
          {i > 0 && ','}
          <a href={`#vb-note-${n}`}>{n}</a>
        </span>
      ))}
    </sup>
  )
}

// ---------------------------------------------------------------------------------------------
// Footnotes: data quality.

type Note = { n: number; key: string; title: string; body: ReactNode }

function Ids({ ids }: { ids: string[] }) {
  return (
    <span className="vb-ids">
      {ids.map((id) => (
        <code key={id}>{id}</code>
      ))}
    </span>
  )
}

function buildNotes(report: Report): Note[] {
  const q = report.quality
  const missingGroups = new Map<string, string[]>()
  for (const m of q.missing) {
    const key = `${assistantLabel(m.assistant)}, ${m.week}`
    missingGroups.set(key, [...(missingGroups.get(key) ?? []), m.questionId])
  }
  const raw: Omit<Note, 'n'>[] = [
    {
      key: 'records',
      title: 'Enregistrements lus',
      body: `${q.records} enregistrements lus dans le fichier importé.`,
    },
    {
      key: 'duplicates',
      title: 'Doublons',
      body: q.duplicates.length ? (
        <>
          {q.duplicates.length} réponses enregistrées plusieurs fois au contenu identique, comptées
          une seule fois.
          <ul>
            {q.duplicates.map((d) => (
              <li key={d.keptId}>
                conservé <code>{d.keptId}</code>, ignoré <Ids ids={d.ignoredIds} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        'Aucun doublon.'
      ),
    },
    {
      key: 'conflicts',
      title: 'Conflits',
      body: q.conflicts.length ? (
        <>
          {q.conflicts.length} réponses enregistrées plusieurs fois au contenu différent ; seul le
          plus ancien enregistrement compte.
          <ul>
            {q.conflicts.map((d) => (
              <li key={d.keptId}>
                conservé <code>{d.keptId}</code>, ignoré <Ids ids={d.ignoredIds} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        'Aucun conflit.'
      ),
    },
    {
      key: 'failed',
      title: 'Collectes en échec',
      body: q.failed.length ? (
        <>
          {q.failed.length} collectes en échec, exclues des calculs :{' '}
          {q.failed.map((f, i) => (
            <span key={f.id}>
              {i > 0 && ', '}
              <code>{f.id}</code> ({f.error})
            </span>
          ))}
          .
        </>
      ) : (
        'Aucune collecte en échec.'
      ),
    },
    {
      key: 'empty',
      title: 'Réponses vides',
      body: q.empty.length ? (
        <>
          {q.empty.length} réponse{q.empty.length > 1 ? 's' : ''} sans texte, exclue
          {q.empty.length > 1 ? 's' : ''} des calculs : <Ids ids={q.empty} />.
        </>
      ) : (
        'Aucune réponse vide.'
      ),
    },
    {
      key: 'missing',
      title: 'Réponses manquantes',
      body: q.missing.length ? (
        <>
          {q.missing.length} réponses absentes du fichier (assistant × question × semaine) :
          <ul>
            {[...missingGroups].map(([where, ids]) => (
              <li key={where}>
                {where} : <Ids ids={ids} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        'Aucune réponse manquante.'
      ),
    },
    {
      key: 'rejected',
      title: 'Enregistrements hors configuration',
      body: q.rejected.length ? (
        <>
          {q.rejected.length} enregistrements écartés :{' '}
          {q.rejected.map((r, i) => (
            <span key={r.id}>
              {i > 0 && ', '}
              <code>{r.id}</code> ({r.reason})
            </span>
          ))}
          .
        </>
      ) : (
        'Aucun enregistrement hors configuration.'
      ),
    },
  ]
  return raw.map((note, i) => ({ ...note, n: i + 1 }))
}

const refsFor = (notes: Note[], keys: string[], report: Report) =>
  notes
    .filter((n) => keys.includes(n.key))
    .filter((n) => {
      const q = report.quality
      if (n.key === 'missing') return q.missing.length > 0
      if (n.key === 'failed') return q.failed.length > 0
      if (n.key === 'empty') return q.empty.length > 0
      return true
    })
    .map((n) => n.n)

// ---------------------------------------------------------------------------------------------
// Factual sentences (descriptive only).

function buildFacts(report: Report, metric: Metric, incompleteRefs: number[]): ReactNode[] {
  const { brands, combined, cells } = report
  const tracked = brands[0]
  const word = metricWord(metric)
  const latest = combined[combined.length - 1]
  const first = combined[0]
  const pct = (w: CombinedWeek, b: string) => toPercent(w.brands[b].rates[metric])
  const strong = (s: string) => <strong>{s}</strong>
  const facts: ReactNode[] = []

  // 1. Position of the tracked brand in the latest week.
  const t = pct(latest, tracked)
  const others = brands.slice(1).filter((b) => pct(latest, b) !== null)
  if (t !== null && others.length) {
    const ahead = others.filter((b) => (pct(latest, b) ?? 0) > t)
    const tied = others.filter((b) => pct(latest, b) === t)
    const list = (bs: string[]) =>
      bs.map((b, i) => (
        <span key={b}>
          {i > 0 && (i === bs.length - 1 ? ' et ' : ', ')}
          {b} ({formatRate(latest.brands[b].rates[metric])})
        </span>
      ))
    if (ahead.length === 0) {
      const next = [...others].sort((a, b) => (pct(latest, b) ?? 0) - (pct(latest, a) ?? 0))[0]
      facts.push(
        <>
          En {latest.week.label}, {strong(tracked)} a le taux combiné de {word} le plus élevé des{' '}
          {brands.length} marques ({formatRate(latest.brands[tracked].rates[metric])})
          {tied.length ? <>, à égalité avec {list(tied)}</> : <>, devant {list([next])}</>}.
        </>,
      )
    } else {
      facts.push(
        <>
          En {latest.week.label}, {strong(tracked)} (
          {formatRate(latest.brands[tracked].rates[metric])}) est devancée en taux combiné de {word}{' '}
          par {list(ahead)}.
        </>,
      )
    }
  }

  // 2. Assistant with the highest / lowest rate for the tracked brand, latest week.
  const latestCells = cells
    .filter((c) => c.week.start === latest.week.start && c.brands[tracked].rates[metric] !== null)
    .sort((a, b) => (b.brands[tracked].rates[metric] ?? 0) - (a.brands[tracked].rates[metric] ?? 0))
  if (latestCells.length > 1) {
    const hi = latestCells[0]
    const lo = latestCells[latestCells.length - 1]
    const r = (c: typeof hi) => formatRate(c.brands[tracked].rates[metric])
    if (
      toPercent(hi.brands[tracked].rates[metric]) === toPercent(lo.brands[tracked].rates[metric])
    ) {
      facts.push(
        <>
          Le taux de {word} de {strong(tracked)} est le même sur les {latestCells.length} assistants
          ({r(hi)}).
        </>,
      )
    } else {
      facts.push(
        <>
          C’est sur {strong(assistantLabel(hi.assistant))} que le taux de {word} de {tracked} est le
          plus élevé ({r(hi)}, {formatCoverage(hi.valid, hi.expected)}) et sur{' '}
          {strong(assistantLabel(lo.assistant))} qu’il est le plus bas ({r(lo)},{' '}
          {formatCoverage(lo.valid, lo.expected)}).
        </>,
      )
    }
  }

  // 3. Change since the first week.
  if (combined.length > 1) {
    const from = first.brands[tracked].rates[metric]
    const to = latest.brands[tracked].rates[metric]
    const delta = formatDelta(to, from)
    if (delta) {
      facts.push(
        toPercent(from) === toPercent(to) ? (
          <>
            De {shortWeek(first.week.label)} à {shortWeek(latest.week.label)}, le taux combiné de{' '}
            {word} de {tracked} est resté à {formatRate(to)}.
          </>
        ) : (
          <>
            De {shortWeek(first.week.label)} à {shortWeek(latest.week.label)}, le taux combiné de{' '}
            {word} de {tracked} est passé de {formatRate(from)} à {formatRate(to)} ({delta}).
          </>
        ),
      )
    }
  }

  // 4. Number of weeks where the tracked brand leads.
  const leads = combined.filter((w) => {
    const v = pct(w, tracked)
    return v !== null && brands.slice(1).every((b) => (pct(w, b) ?? -1) <= v)
  }).length
  if (combined.length > 1) {
    facts.push(
      <>
        {tracked} a le taux combiné de {word} le plus élevé (ou à égalité) sur{' '}
        {strong(String(leads))} des {combined.length} semaines.
      </>,
    )
  }

  // 5. Incomplete weeks, least complete first.
  const incomplete = cells
    .filter((c) => isIncomplete(c.valid, c.expected))
    .sort((a, b) => a.valid - b.valid || a.week.start.localeCompare(b.week.start))
  facts.push(
    incomplete.length ? (
      <>
        {incomplete.length} semaine{incomplete.length > 1 ? 's' : ''} incomplète
        {incomplete.length > 1 ? 's' : ''} (réponses valides / attendues) :{' '}
        {incomplete.map((c, i) => (
          <span key={c.assistant + c.week.start}>
            {i > 0 && ', '}
            <span className="vb-nowrap">
              {assistantLabel(c.assistant)} {shortWeek(c.week.label)}{' '}
              <Coverage valid={c.valid} expected={c.expected} />
            </span>
          </span>
        ))}
        . Leurs taux sont affichés tels quels, sans extrapolation, et sont moins comparables.
        <NoteRefs refs={incompleteRefs} />
      </>
    ) : (
      <>Toutes les semaines sont complètes pour les {report.assistants.length} assistants.</>
    ),
  )
  return facts
}

// ---------------------------------------------------------------------------------------------
// Line charts (small multiples).

type Row = {
  label: string
  valid: number
  expected: number
  values: Record<string, number | null>
  detail?: { assistant: string; valid: number; expected: number; rate: number | null }[]
}

type DotProps = { cx?: number; cy?: number; index?: number; payload?: Row }

function makeDot(brands: string[], brand: string, lastIndex: number, active = false) {
  const color = brandColor(brands, brand)
  const tracked = brand === brands[0]
  return (p: DotProps) => {
    const key = `${brand}-${p.index}${active ? '-a' : ''}`
    const value = p.payload?.values[brand]
    if (p.cx == null || p.cy == null || value == null || !p.payload) return <g key={key} />
    const hollow = isIncomplete(p.payload.valid, p.payload.expected)
    const r = (tracked ? 5 : 4) + (active ? 1.5 : 0)
    const showLabel = tracked && !active && p.index === lastIndex
    return (
      <g key={key}>
        {hollow ? (
          <>
            <circle cx={p.cx} cy={p.cy} r={r + 2} fill={COLORS.surface} />
            <circle
              cx={p.cx}
              cy={p.cy}
              r={r}
              fill={COLORS.surface}
              stroke={color}
              strokeWidth={2}
            />
          </>
        ) : (
          <circle cx={p.cx} cy={p.cy} r={r} fill={color} stroke={COLORS.surface} strokeWidth={2} />
        )}
        {showLabel && (
          <text
            x={p.cx + 10}
            y={p.cy}
            dy="0.35em"
            fontSize={12}
            fontWeight={700}
            fill={COLORS.text}
            className="vb-endlabel"
          >
            {formatRate(value / 100)}
          </text>
        )}
      </g>
    )
  }
}

function WeekTick(props: {
  x?: number | string
  y?: number | string
  payload?: { value?: unknown }
}) {
  const { x = 0, y = 0, payload } = props
  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="middle" dy={14} fontSize={12} fill={COLORS.text}>
        {shortWeek(String(payload?.value ?? ''))}
      </text>
    </g>
  )
}

function LineTip({ row, brands, metric }: { row: Row; brands: string[]; metric: Metric }) {
  return (
    <div className="vb-tip">
      <div className="vb-tip-head">
        <strong>{row.label}</strong>
        <span>
          <Coverage valid={row.valid} expected={row.expected} /> réponses valides
        </span>
      </div>
      {isIncomplete(row.valid, row.expected) && (
        <div className="vb-tip-warn">Semaine incomplète : taux moins comparable</div>
      )}
      <div className="vb-tip-sub">Taux de {metricWord(metric)}</div>
      {brands.map((b, i) => (
        <div key={b} className={i === 0 ? 'vb-tip-row vb-tip-tracked' : 'vb-tip-row'}>
          <span
            className="vb-key"
            style={{ background: brandColor(brands, b), height: i === 0 ? 3 : 2 }}
          />
          <span className="vb-tip-val">
            {formatRate(row.values[b] == null ? null : (row.values[b] ?? 0) / 100)}
          </span>
          <span className="vb-tip-name">{b}</span>
        </div>
      ))}
    </div>
  )
}

function TrendChart({
  title,
  subtitle,
  rows,
  brands,
  metric,
  height,
}: {
  title: string
  subtitle: ReactNode
  rows: Row[]
  brands: string[]
  metric: Metric
  height: number
}) {
  const last = rows.length - 1
  // Draw competitors first so the tracked brand sits on top.
  const drawOrder = [...brands.slice(1), brands[0]]
  return (
    <figure className="vb-figure">
      <figcaption>
        <span className="vb-figure-title">{title}</span>
        <span className="vb-figure-sub">{subtitle}</span>
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 48, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis
              dataKey="label"
              tick={WeekTick}
              tickLine={false}
              axisLine={{ stroke: COLORS.grid }}
              interval={0}
              padding={{ left: 16, right: 16 }}
              height={24}
            />
            <YAxis
              domain={RATE_DOMAIN}
              ticks={RATE_TICKS}
              tickFormatter={(v: number) => formatRate(v / 100)}
              tick={{ fontSize: 11, fill: COLORS.textSecondary }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: COLORS.textSecondary, strokeWidth: 1 }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as Row | undefined
                return active && row ? <LineTip row={row} brands={brands} metric={metric} /> : null
              }}
            />
            {drawOrder.map((b) => (
              <Line
                key={b}
                type="linear"
                name={b}
                dataKey={(r: Row) => r.values[b]}
                stroke={brandColor(brands, b)}
                strokeWidth={b === brands[0] ? 3.5 : 2}
                strokeOpacity={b === brands[0] ? 1 : 0.85}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={makeDot(brands, b, last)}
                activeDot={makeDot(brands, b, last, true)}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

function Legend({ brands }: { brands: string[] }) {
  return (
    <div className="vb-legend">
      {brands.map((b, i) => (
        <span key={b} className={i === 0 ? 'vb-legend-item vb-legend-tracked' : 'vb-legend-item'}>
          <span
            className="vb-key"
            style={{ background: brandColor(brands, b), height: i === 0 ? 4 : 2 }}
          />
          {b}
          {i === 0 && <span className="vb-legend-hint"> (marque suivie)</span>}
        </span>
      ))}
      <span className="vb-legend-item vb-legend-muted">
        <HollowDot /> point creux = semaine incomplète
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Latest week, brand by brand (small horizontal bars).

type BarRow = { brand: string; value: number | null }

function LatestBars({ report, metric }: { report: Report; metric: Metric }) {
  const { brands, combined, cells } = report
  const latest = combined[combined.length - 1]
  const incomplete = isIncomplete(latest.valid, latest.expected)
  const rows: BarRow[] = brands.map((b) => ({
    brand: b,
    value: toPercent(latest.brands[b].rates[metric]),
  }))
  const latestCells = cells.filter((c) => c.week.start === latest.week.start)
  return (
    <div style={{ height: brands.length * 34 + 8 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 0 }}>
          <XAxis type="number" domain={RATE_DOMAIN} hide />
          <YAxis
            type="category"
            dataKey="brand"
            width={84}
            tickLine={false}
            axisLine={{ stroke: COLORS.grid }}
            tick={(p: {
              x?: number | string
              y?: number | string
              payload?: { value?: unknown }
            }) => (
              <text
                x={Number(p.x) - 8}
                y={Number(p.y)}
                dy="0.35em"
                textAnchor="end"
                fontSize={13}
                fontWeight={p.payload?.value === brands[0] ? 700 : 400}
                fill={COLORS.text}
              >
                {String(p.payload?.value ?? '')}
              </text>
            )}
          />
          <Tooltip
            cursor={{ fill: '#f3f3f3' }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as BarRow | undefined
              if (!active || !row) return null
              return (
                <div className="vb-tip">
                  <div className="vb-tip-head">
                    <strong>
                      {row.brand} · {formatRate(latest.brands[row.brand].rates[metric])}
                    </strong>
                    <span>
                      <Coverage valid={latest.valid} expected={latest.expected} />
                    </span>
                  </div>
                  <div className="vb-tip-sub">Détail par assistant</div>
                  {latestCells.map((c) => (
                    <div key={c.assistant} className="vb-tip-row">
                      <span className="vb-tip-val">
                        {formatRate(c.brands[row.brand].rates[metric])}
                      </span>
                      <span className="vb-tip-name">
                        {assistantLabel(c.assistant)} ·{' '}
                        <Coverage valid={c.valid} expected={c.expected} />
                      </span>
                    </div>
                  ))}
                </div>
              )
            }}
          />
          <Bar dataKey="value" barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {rows.map((r) => (
              <Cell
                key={r.brand}
                fill={
                  incomplete ? `url(#${hatchId(brands, r.brand)})` : brandColor(brands, r.brand)
                }
              />
            ))}
            <LabelList
              dataKey="value"
              position="right"
              fontSize={12}
              fill={COLORS.text}
              formatter={(v: unknown) => (typeof v === 'number' ? formatRate(v / 100) : '—')}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Compact table of exact values.

function ValuesTable({ report, metric }: { report: Report; metric: Metric }) {
  const { brands, combined, cells, assistants } = report
  return (
    <div className="vb-table-wrap">
      <table className="vb-table">
        <caption>
          Taux de {metricWord(metric)} par semaine : ensemble des assistants (taux combiné), puis
          par assistant.
        </caption>
        <thead>
          <tr>
            <th scope="col">Semaine</th>
            <th scope="col">Assistant</th>
            <th scope="col" className="vb-num">
              Réponses valides
            </th>
            {brands.map((b, i) => (
              <th key={b} scope="col" className={i === 0 ? 'vb-num vb-col-tracked' : 'vb-num'}>
                <span className="vb-swatch" style={{ background: brandColor(brands, b) }} />
                {b}
              </th>
            ))}
          </tr>
        </thead>
        {combined.map((w) => {
          const weekCells = assistants
            .map((a) => cells.find((c) => c.assistant === a && c.week.start === w.week.start))
            .filter((c) => c !== undefined)
          return (
            <tbody key={w.week.start}>
              <tr className="vb-row-combined">
                <th scope="row" rowSpan={weekCells.length + 1}>
                  {w.week.label}
                </th>
                <td>Combiné</td>
                <td className="vb-num">
                  <Coverage valid={w.valid} expected={w.expected} />
                </td>
                {brands.map((b, i) => (
                  <td key={b} className={i === 0 ? 'vb-num vb-col-tracked' : 'vb-num'}>
                    {formatRate(w.brands[b].rates[metric])}
                  </td>
                ))}
              </tr>
              {weekCells.map((c) => (
                <tr key={c.assistant}>
                  <td>{assistantLabel(c.assistant)}</td>
                  <td className="vb-num">
                    <Coverage valid={c.valid} expected={c.expected} />
                  </td>
                  {brands.map((b, i) => (
                    <td key={b} className={i === 0 ? 'vb-num vb-col-tracked' : 'vb-num'}>
                      {formatRate(c.brands[b].rates[metric])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )
        })}
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Settings: import, aliases, configuration.

function ImportArea({ props }: { props: GeoData }) {
  return (
    <div className="vb-import">
      <label className="vb-file">
        <span>Importer un fichier de réponses (JSON)</span>
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) props.importFile(f)
            e.target.value = ''
          }}
        />
      </label>
      <button type="button" className="vb-btn" onClick={() => props.loadSample()}>
        Charger les données d’exemple
      </button>
      <p className="vb-muted">
        Source : {props.source ?? 'aucune donnée chargée'}
        {props.report && <> · {props.report.quality.records} enregistrements lus</>}
      </p>
    </div>
  )
}

function AliasEditor({
  brands,
  aliases,
  setAliases,
  resetAliases,
}: {
  brands: string[]
  aliases: Aliases
  setAliases: (a: Aliases) => void
  resetAliases: () => void
}) {
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(brands.map((b) => [b, (aliases[b] ?? []).join(', ')])),
  )
  const apply = () =>
    setAliases(
      Object.fromEntries(
        brands.map((b) => [
          b,
          (draft[b] ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        ]),
      ),
    )
  return (
    <form
      className="vb-aliases"
      onSubmit={(e) => {
        e.preventDefault()
        apply()
      }}
    >
      {brands.map((b, i) => (
        <label key={b} className="vb-alias-row">
          <span className={i === 0 ? 'vb-alias-name vb-strong' : 'vb-alias-name'}>
            <span className="vb-swatch" style={{ background: brandColor(brands, b) }} />
            {b}
          </span>
          <input
            type="text"
            value={draft[b] ?? ''}
            placeholder="aucun alias"
            onChange={(e) => setDraft({ ...draft, [b]: e.target.value })}
          />
        </label>
      ))}
      <p className="vb-muted">
        Alias séparés par des virgules. Une technologie partagée par plusieurs marques (OLED, QLED…)
        n’est jamais un alias.
      </p>
      <div className="vb-actions">
        <button type="submit" className="vb-btn vb-btn-primary">
          Appliquer et recalculer
        </button>
        <button type="button" className="vb-btn" onClick={resetAliases}>
          Revenir aux alias par défaut
        </button>
      </div>
    </form>
  )
}

function ConfigSummary({ config }: { config: GeoData['config'] }) {
  return (
    <dl className="vb-config">
      <dt>Marque suivie</dt>
      <dd>{config.brand.name}</dd>
      <dt>Concurrents</dt>
      <dd>{config.competitors.map((c) => c.name).join(', ')}</dd>
      <dt>Assistants</dt>
      <dd>{config.assistants.map(assistantLabel).join(', ')}</dd>
      <dt>Questions suivies</dt>
      <dd>
        {config.questions.length} (soit {config.questions.length} réponses attendues par assistant
        et par semaine)
      </dd>
      <dt>Marché</dt>
      <dd>{config.market}</dd>
    </dl>
  )
}

function Settings({ props }: { props: GeoData }) {
  const brands = [props.config.brand.name, ...props.config.competitors.map((c) => c.name)]
  return (
    <div className="vb-settings">
      <section>
        <h3>Import des données</h3>
        <ImportArea props={props} />
      </section>
      <section>
        <h3>Alias des marques</h3>
        <AliasEditor
          key={JSON.stringify(props.aliases)}
          brands={brands}
          aliases={props.aliases}
          setAliases={props.setAliases}
          resetAliases={props.resetAliases}
        />
      </section>
      <section>
        <h3>Configuration (lecture seule)</h3>
        <ConfigSummary config={props.config} />
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Page.

export function VariantB(props: GeoData) {
  const { report, config } = props
  const [metric, setMetric] = useState<Metric>('presence')
  const [open, setOpen] = useState(false)
  const tracked = config.brand.name

  return (
    <div className="vb-page">
      <header className="vb-toolbar">
        <div className="vb-toolbar-inner">
          <span className="vb-masthead">
            Suivi GEO · <strong>{tracked}</strong>
          </span>
          <fieldset className="vb-seg" aria-label="Indicateur affiché">
            {METRIC_ORDER.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={metric === m}
                className={metric === m ? 'vb-seg-on' : undefined}
                onClick={() => setMetric(m)}
              >
                {METRIC_LABELS[m]}
              </button>
            ))}
          </fieldset>
          <button
            type="button"
            className="vb-settings-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            Paramètres {open ? '▴' : '▾'}
          </button>
        </div>
        {props.error && (
          <p className="vb-error" role="alert">
            {props.error}
          </p>
        )}
        {open && (
          <div className="vb-toolbar-panel">
            <Settings props={props} />
          </div>
        )}
      </header>

      <main className="vb-column">
        {report === null ? (
          <section className="vb-empty">
            <h1>Aucune donnée chargée</h1>
            <p>
              Importez un fichier de réponses collectées auprès des assistants, ou chargez les
              données d’exemple pour lire le rapport.
            </p>
            <ImportArea props={props} />
          </section>
        ) : (
          <ReportView report={report} metric={metric} source={props.source} />
        )}
      </main>
    </div>
  )
}

function ReportView({
  report,
  metric,
  source,
}: {
  report: Report
  metric: Metric
  source: string | null
}) {
  const { brands, combined, cells, assistants } = report
  if (combined.length === 0) {
    return <p className="vb-muted">Le fichier ne contient aucune réponse exploitable.</p>
  }
  const tracked = brands[0]
  const latest = combined[combined.length - 1]
  const previous = combined.length > 1 ? combined[combined.length - 2] : null
  const rate = latest.brands[tracked].rates[metric]
  const delta = previous ? formatDelta(rate, previous.brands[tracked].rates[metric]) : null
  const notes = buildNotes(report)
  const incompleteRefs = refsFor(notes, ['missing', 'failed', 'empty'], report)
  const facts = buildFacts(report, metric, incompleteRefs)
  const word = metricWord(metric)
  const latestIncomplete = isIncomplete(latest.valid, latest.expected)

  const combinedRows: Row[] = combined.map((w) => ({
    label: w.week.label,
    valid: w.valid,
    expected: w.expected,
    values: Object.fromEntries(brands.map((b) => [b, toPercent(w.brands[b].rates[metric])])),
  }))
  const assistantRows = (assistant: string): Row[] =>
    cells
      .filter((c) => c.assistant === assistant)
      .map((c) => ({
        label: c.week.label,
        valid: c.valid,
        expected: c.expected,
        values: Object.fromEntries(brands.map((b) => [b, toPercent(c.brands[b].rates[metric])])),
      }))
  const coverageLine = (rows: Row[]) => (
    <>
      Réponses valides :{' '}
      {rows.map((r, i) => (
        <span key={r.label}>
          {i > 0 && ' · '}
          {shortWeek(r.label)} <Coverage valid={r.valid} expected={r.expected} />
        </span>
      ))}
    </>
  )

  return (
    <article className="vb-report">
      <svg width="0" height="0" className="vb-defs" aria-hidden="true">
        <HatchDefs brands={brands} />
      </svg>

      <p className="vb-kicker">
        Rapport hebdomadaire · {latest.week.label} · {source}
        <NoteRefs refs={[1]} />
      </p>

      <section
        className="vb-hero"
        style={{ borderLeftColor: brandColor(brands, tracked) }}
        aria-label="Chiffre clé"
      >
        <p className="vb-hero-label">
          Taux combiné de {word} de <strong>{tracked}</strong>, tous assistants, {latest.week.label}
        </p>
        <p className="vb-hero-figure">
          <span className="vb-hero-value">{formatRate(rate)}</span>
          {delta && (
            <span className="vb-hero-delta">
              {delta}
              <span className="vb-muted"> vs {previous ? shortWeek(previous.week.label) : ''}</span>
            </span>
          )}
        </p>
        <p className="vb-hero-cov">
          <Coverage valid={latest.valid} expected={latest.expected} /> réponses valides
          {latestIncomplete && (
            <>
              {' '}
              · semaine incomplète, chiffre moins comparable
              <NoteRefs refs={incompleteRefs} />
            </>
          )}
        </p>
        <p className="vb-hero-def">
          <strong>{METRIC_LABELS[metric]} :</strong> {METRIC_DEFINITIONS[metric]} Taux = réponses
          concernées ÷ réponses valides.
        </p>
      </section>

      <section className="vb-section">
        <h2>
          Les {brands.length} marques en {shortWeek(latest.week.label)}
        </h2>
        <p className="vb-lede">
          Taux combiné de {word}, tous assistants.{' '}
          {latestIncomplete && (
            <>
              Barres hachurées : semaine incomplète (
              <Coverage valid={latest.valid} expected={latest.expected} />
              ).
            </>
          )}
        </p>
        <LatestBars report={report} metric={metric} />
      </section>

      <section className="vb-section">
        <h2>En bref</h2>
        <ul className="vb-facts">
          {facts.map((f, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static list rebuilt on each render
            <li key={i}>{f}</li>
          ))}
        </ul>
      </section>

      <section className="vb-section">
        <h2>Évolution semaine par semaine</h2>
        <p className="vb-lede">
          Taux de {word} en %, même axe de 0 à 100 % pour tous les graphiques. Survolez un graphique
          pour lire toutes les valeurs d’une semaine.
        </p>
        <Legend brands={brands} />
        <TrendChart
          title="Tous assistants (taux combiné)"
          subtitle={coverageLine(combinedRows)}
          rows={combinedRows}
          brands={brands}
          metric={metric}
          height={230}
        />
        {assistants.map((a) => {
          const rows = assistantRows(a)
          return (
            <TrendChart
              key={a}
              title={assistantLabel(a)}
              subtitle={coverageLine(rows)}
              rows={rows}
              brands={brands}
              metric={metric}
              height={170}
            />
          )
        })}
        <p className="vb-muted vb-small">
          Au plus {latest.expected / Math.max(1, assistants.length)} réponses par assistant et par
          semaine : un écart de 10 à 20 points d’une semaine à l’autre peut n’être que du bruit.
        </p>
      </section>

      <section className="vb-section">
        <h2>Valeurs exactes</h2>
        <ValuesTable report={report} metric={metric} />
      </section>

      <section className="vb-section vb-notes">
        <h2>Qualité des données</h2>
        <ol>
          {notes.map((n) => (
            <li key={n.key} id={`vb-note-${n.n}`} value={n.n}>
              <strong>{n.title}.</strong> {n.body}
            </li>
          ))}
        </ol>
      </section>
    </article>
  )
}
