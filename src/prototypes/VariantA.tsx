import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { METRICS, type Metric, type Report } from '../domain/analyze'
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
import './VariantA.css'

// PROTOTYPE — throwaway. Variant A: classic dashboard (overview chart, one card per assistant).
export const name = 'Tableau de bord'

/** One chart row: a calendar week, its coverage, and one percent value per brand. */
type Row = {
  start: string
  label: string
  valid: number
  expected: number
  [brand: string]: string | number | null
}

const barFill = (brands: string[], brand: string, row: Row) =>
  isIncomplete(row.valid, row.expected)
    ? `url(#${hatchId(brands, brand)})`
    : brandColor(brands, brand)

/** Two-line x-axis tick: the week, then its coverage (flagged when incomplete). */
function WeekTick(props: { x?: unknown; y?: unknown; value: unknown; rows: Row[] }) {
  const row = props.rows.find((r) => r.start === props.value)
  if (!row) return null
  const incomplete = isIncomplete(row.valid, row.expected)
  return (
    <g transform={`translate(${Number(props.x)},${Number(props.y)})`}>
      <text y={14} textAnchor="middle" fontSize={12} fill={COLORS.text}>
        {row.label}
      </text>
      <text
        y={30}
        textAnchor="middle"
        fontSize={11}
        fontWeight={incomplete ? 600 : 400}
        fill={incomplete ? COLORS.text : COLORS.textSecondary}
      >
        {incomplete ? '⚠ ' : ''}
        {formatCoverage(row.valid, row.expected)}
      </text>
    </g>
  )
}

function RateChart({
  brands,
  rows,
  height,
  tooltip,
  labelTracked,
}: {
  brands: string[]
  rows: Row[]
  height: number
  tooltip: (start: string) => React.ReactNode
  labelTracked: boolean
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 22, right: 8, bottom: 4, left: -8 }} barGap={2}>
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis
          dataKey="start"
          height={42}
          interval={0}
          axisLine={{ stroke: COLORS.grid }}
          tickLine={false}
          tick={(p) => <WeekTick x={p.x} y={p.y} value={p.payload?.value} rows={rows} />}
        />
        <YAxis
          domain={RATE_DOMAIN}
          ticks={[0, 25, 50, 75, 100]}
          tickFormatter={(v: number) => formatRate(v / 100)}
          tick={{ fontSize: 11, fill: COLORS.textSecondary }}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip
          cursor={{ fill: '#f2f4f7' }}
          content={({ active, label }) =>
            active && typeof label === 'string' ? tooltip(label) : null
          }
        />
        {brands.map((brand, i) => (
          <Bar
            key={brand}
            dataKey={brand}
            name={brand}
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
            fillOpacity={i === 0 ? 1 : 0.85}
          >
            {rows.map((row) => (
              <Cell key={row.start} fill={barFill(brands, brand, row)} />
            ))}
            {labelTracked && i === 0 && (
              <LabelList
                dataKey={brand}
                position="top"
                fontSize={11}
                fontWeight={600}
                fill={COLORS.text}
                formatter={(v) => (typeof v === 'number' ? formatRate(v / 100) : '')}
              />
            )}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

function Swatch({
  brands,
  brand,
  hatched,
}: {
  brands: string[]
  brand: string
  hatched?: boolean
}) {
  return (
    <svg width="12" height="12" aria-hidden="true" className="va-swatch">
      <rect
        width="12"
        height="12"
        rx="3"
        fill={hatched ? `url(#${hatchId(brands, brand)})` : brandColor(brands, brand)}
      />
    </svg>
  )
}

function Legend({ brands }: { brands: string[] }) {
  return (
    <ul className="va-legend">
      {brands.map((brand, i) => (
        <li key={brand} className={i === 0 ? 'va-legend-tracked' : undefined}>
          <Swatch brands={brands} brand={brand} />
          {brand}
          {i === 0 && <span className="va-tag">marque suivie</span>}
        </li>
      ))}
      <li className="va-legend-hatch">
        <Swatch brands={brands} brand={brands[0]} hatched />
        Semaine incomplète (moins de réponses valides que de questions)
      </li>
    </ul>
  )
}

function RateTable({
  brands,
  rows,
  coverageTitle,
}: {
  brands: string[]
  rows: Row[]
  coverageTitle: string
}) {
  return (
    <table className="va-table">
      <thead>
        <tr>
          <th>Semaine</th>
          <th>{coverageTitle}</th>
          {brands.map((b, i) => (
            <th key={b} className={i === 0 ? 'va-tracked' : undefined}>
              <Swatch brands={brands} brand={b} /> {b}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const incomplete = isIncomplete(row.valid, row.expected)
          return (
            <tr key={row.start} className={incomplete ? 'va-row-incomplete' : undefined}>
              <td>{row.label}</td>
              <td>
                {incomplete ? '⚠ ' : ''}
                {formatCoverage(row.valid, row.expected)}
              </td>
              {brands.map((b, i) => {
                const v = row[b]
                return (
                  <td key={b} className={i === 0 ? 'va-tracked' : undefined}>
                    {formatRate(typeof v === 'number' ? v / 100 : null)}
                  </td>
                )
              })}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function CombinedTooltip({
  report,
  metric,
  start,
}: {
  report: Report
  metric: Metric
  start: string
}) {
  const week = report.combined.find((c) => c.week.start === start)
  if (!week) return null
  const cells = report.assistants.map(
    (a) => report.cells.find((c) => c.assistant === a && c.week.start === start) ?? null,
  )
  return (
    <div className="va-tooltip">
      <div className="va-tooltip-title">
        {week.week.label} · taux de {METRIC_LABELS[metric].toLowerCase()}
      </div>
      <table>
        <thead>
          <tr>
            <th />
            <th>
              Combiné
              <br />
              <span className="va-muted">{formatCoverage(week.valid, week.expected)}</span>
            </th>
            {cells.map((c, i) => (
              <th key={report.assistants[i]}>
                {assistantLabel(report.assistants[i])}
                <br />
                <span className={c && isIncomplete(c.valid, c.expected) ? 'va-warn' : 'va-muted'}>
                  {c && isIncomplete(c.valid, c.expected) ? '⚠ ' : ''}
                  {c ? formatCoverage(c.valid, c.expected) : '—'}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.brands.map((b, i) => (
            <tr key={b} className={i === 0 ? 'va-tracked' : undefined}>
              <td>
                <span
                  className="va-line-key"
                  style={{ background: brandColor(report.brands, b) }}
                />
                {b}
              </td>
              <td className="va-strong">{formatRate(week.brands[b].rates[metric])}</td>
              {cells.map((c, j) => (
                <td key={report.assistants[j]}>
                  {formatRate(c ? c.brands[b].rates[metric] : null)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function AssistantTooltip({
  report,
  metric,
  assistant,
  start,
}: {
  report: Report
  metric: Metric
  assistant: string
  start: string
}) {
  const cell = report.cells.find((c) => c.assistant === assistant && c.week.start === start)
  if (!cell) return null
  const incomplete = isIncomplete(cell.valid, cell.expected)
  return (
    <div className="va-tooltip">
      <div className="va-tooltip-title">
        {assistantLabel(assistant)} · {cell.week.label}
      </div>
      <div className={incomplete ? 'va-warn' : 'va-muted'}>
        {incomplete ? '⚠ Semaine incomplète : ' : 'Réponses valides : '}
        {formatCoverage(cell.valid, cell.expected)}
      </div>
      <table>
        <tbody>
          {report.brands.map((b, i) => (
            <tr key={b} className={i === 0 ? 'va-tracked' : undefined}>
              <td>
                <span
                  className="va-line-key"
                  style={{ background: brandColor(report.brands, b) }}
                />
                {b}
              </td>
              <td className="va-strong">{formatRate(cell.brands[b].rates[metric])}</td>
              <td className="va-muted">
                {cell.brands[b].counts[metric]}/{cell.valid}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Dashboard({ report, metric }: { report: Report; metric: Metric }) {
  const { brands } = report
  const combinedRows: Row[] = report.combined.map((c) => ({
    start: c.week.start,
    label: c.week.label,
    valid: c.valid,
    expected: c.expected,
    ...Object.fromEntries(brands.map((b) => [b, toPercent(c.brands[b].rates[metric])])),
  }))
  const rowsFor = (assistant: string): Row[] =>
    report.cells
      .filter((c) => c.assistant === assistant)
      .map((c) => ({
        start: c.week.start,
        label: c.week.label,
        valid: c.valid,
        expected: c.expected,
        ...Object.fromEntries(brands.map((b) => [b, toPercent(c.brands[b].rates[metric])])),
      }))
  const metricName = METRIC_LABELS[metric].toLowerCase()

  return (
    <>
      <section className="va-card va-overview">
        <header className="va-card-head">
          <div>
            <h2>Taux combiné de {metricName} par semaine, tous assistants</h2>
            <p className="va-muted">
              Réponses avec {metricName} ÷ réponses valides, sur les {report.assistants.length}{' '}
              assistants ensemble. Survolez une semaine pour le détail par assistant.
            </p>
          </div>
        </header>
        <Legend brands={brands} />
        <RateChart
          brands={brands}
          rows={combinedRows}
          height={340}
          labelTracked
          tooltip={(start) => <CombinedTooltip report={report} metric={metric} start={start} />}
        />
        <details className="va-details">
          <summary>Voir les chiffres</summary>
          <RateTable brands={brands} rows={combinedRows} coverageTitle="Réponses valides" />
        </details>
      </section>

      <div className="va-cards">
        {report.assistants.map((assistant) => {
          const rows = rowsFor(assistant)
          const incomplete = rows.filter((r) => isIncomplete(r.valid, r.expected))
          return (
            <section key={assistant} className="va-card">
              <header className="va-card-head">
                <h3>{assistantLabel(assistant)}</h3>
                {incomplete.length > 0 ? (
                  <span className="va-badge-warn">
                    ⚠ Incomplète :{' '}
                    {incomplete
                      .map(
                        (r) => `${r.label.split(' ')[0]} (${formatCoverage(r.valid, r.expected)})`,
                      )
                      .join(', ')}
                  </span>
                ) : (
                  <span className="va-badge-ok">Toutes les semaines complètes</span>
                )}
              </header>
              <p className="va-muted va-card-sub">Taux de {metricName} par semaine</p>
              <RateChart
                brands={brands}
                rows={rows}
                height={250}
                labelTracked={false}
                tooltip={(start) => (
                  <AssistantTooltip
                    report={report}
                    metric={metric}
                    assistant={assistant}
                    start={start}
                  />
                )}
              />
              <details className="va-details">
                <summary>Voir les chiffres</summary>
                <RateTable brands={brands} rows={rows} coverageTitle="Valides" />
              </details>
            </section>
          )
        })}
      </div>
    </>
  )
}

function IdList({ ids }: { ids: string[] }) {
  return (
    <span className="va-ids">
      {ids.map((id) => (
        <code key={id}>{id}</code>
      ))}
    </span>
  )
}

function QualityPanel({ report }: { report: Report }) {
  const q = report.quality
  const groups: { title: string; hint: string; count: number; body: React.ReactNode }[] = [
    {
      title: 'Doublons',
      hint: 'comptés une fois',
      count: q.duplicates.length,
      body: q.duplicates.map((d) => (
        <li key={d.keptId}>
          <code>{d.keptId}</code> retenu · ignoré(s) : <IdList ids={d.ignoredIds} />
        </li>
      )),
    },
    {
      title: 'Conflits',
      hint: 'le plus ancien est retenu',
      count: q.conflicts.length,
      body: q.conflicts.map((d) => (
        <li key={d.keptId}>
          <code>{d.keptId}</code> retenu · écarté(s) : <IdList ids={d.ignoredIds} />
        </li>
      )),
    },
    {
      title: 'Collectes en échec',
      hint: 'exclues des calculs',
      count: q.failed.length,
      body: q.failed.map((f) => (
        <li key={f.id}>
          <code>{f.id}</code> — {f.error}
        </li>
      )),
    },
    {
      title: 'Réponses vides',
      hint: 'exclues des calculs',
      count: q.empty.length,
      body: q.empty.length ? (
        <li>
          <IdList ids={q.empty} />
        </li>
      ) : null,
    },
    {
      title: 'Réponses manquantes',
      hint: 'absentes du fichier',
      count: q.missing.length,
      body: q.missing.map((m) => (
        <li key={`${m.assistant}|${m.week}|${m.questionId}`}>
          {assistantLabel(m.assistant)} · {m.week} · <code>{m.questionId}</code>
        </li>
      )),
    },
    {
      title: 'Enregistrements hors configuration',
      hint: 'exclus',
      count: q.rejected.length,
      body: q.rejected.map((r) => (
        <li key={r.id}>
          <code>{r.id}</code> — {r.reason}
        </li>
      )),
    },
  ]
  return (
    <section className="va-card">
      <header className="va-card-head">
        <h2>Qualité des données</h2>
        <span className="va-muted">
          <strong className="va-text">{q.records}</strong> enregistrements lus
        </span>
      </header>
      <div className="va-quality">
        {groups.map((g) => (
          <div key={g.title} className={g.count ? 'va-q va-q-flag' : 'va-q'}>
            <div className="va-q-head">
              <span className="va-q-count">{g.count}</span>
              <span>
                <strong>{g.title}</strong>
                <br />
                <span className="va-muted">{g.hint}</span>
              </span>
            </div>
            {g.count > 0 && <ul className="va-q-list">{g.body}</ul>}
          </div>
        ))}
      </div>
    </section>
  )
}

function AliasEditor({
  brands,
  aliases,
  setAliases,
  resetAliases,
}: {
  brands: string[]
  aliases: GeoData['aliases']
  setAliases: GeoData['setAliases']
  resetAliases: GeoData['resetAliases']
}) {
  const toDrafts = () => Object.fromEntries(brands.map((b) => [b, (aliases[b] ?? []).join(', ')]))
  const [drafts, setDrafts] = useState<Record<string, string>>(toDrafts)
  // biome-ignore lint/correctness/useExhaustiveDependencies: resync the fields when aliases change
  useEffect(() => setDrafts(toDrafts()), [aliases])

  const apply = (e: FormEvent) => {
    e.preventDefault()
    setAliases(
      Object.fromEntries(
        brands.map((b) => [
          b,
          (drafts[b] ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        ]),
      ),
    )
  }

  return (
    <section className="va-card">
      <header className="va-card-head">
        <h2>Alias des marques</h2>
      </header>
      <p className="va-muted">
        Noms propres à une seule marque (gamme, technologie exclusive), séparés par des virgules.
        Une technologie partagée (OLED, QLED, Mini LED) n’est jamais un alias.
      </p>
      <form onSubmit={apply} className="va-alias-form">
        {brands.map((b) => (
          <label key={b} className="va-alias-row">
            <span className="va-alias-brand">
              <Swatch brands={brands} brand={b} /> {b}
            </span>
            <input
              type="text"
              value={drafts[b] ?? ''}
              placeholder="aucun alias"
              onChange={(e) => setDrafts({ ...drafts, [b]: e.target.value })}
            />
          </label>
        ))}
        <div className="va-alias-actions">
          <button type="submit" className="va-btn va-btn-primary">
            Appliquer et recalculer
          </button>
          <button type="button" className="va-btn" onClick={resetAliases}>
            Revenir aux alias par défaut
          </button>
        </div>
      </form>
    </section>
  )
}

function ConfigSummary({ config }: { config: GeoData['config'] }) {
  return (
    <section className="va-card">
      <header className="va-card-head">
        <h2>Configuration</h2>
        <span className="va-muted">lecture seule</span>
      </header>
      <dl className="va-config">
        <dt>Marque suivie</dt>
        <dd>
          <strong>{config.brand.name}</strong>
        </dd>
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
    </section>
  )
}

export function VariantA(props: GeoData) {
  const { report, config } = props
  const [metric, setMetric] = useState<Metric>('presence')
  const brands = useMemo(
    () => report?.brands ?? [config.brand.name, ...config.competitors.map((c) => c.name)],
    [report, config],
  )

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) props.importFile(f)
    e.target.value = ''
  }

  return (
    <div className="va-page">
      <svg width="0" height="0" className="va-defs" aria-hidden="true">
        <HatchDefs brands={brands} />
      </svg>

      <header className="va-topbar">
        <div className="va-title">
          <h1>Suivi GEO</h1>
          <p>
            Présence de <strong>{config.brand.name}</strong> et de ses concurrents dans les réponses
            des assistants IA
          </p>
        </div>
        <div className="va-import">
          <label className="va-btn">
            Importer un fichier JSON
            <input type="file" accept=".json,application/json" onChange={onFile} hidden />
          </label>
          <button type="button" className="va-btn" onClick={props.loadSample}>
            Charger les données d’exemple
          </button>
          <span className="va-source">
            {props.source ? (
              <>
                Source : <strong>{props.source}</strong>
              </>
            ) : (
              'Aucun fichier chargé'
            )}
          </span>
        </div>
        <fieldset className="va-metric">
          <legend>Indicateur</legend>
          {METRICS.map((m) => (
            <label key={m} className={m === metric ? 'va-seg va-seg-on' : 'va-seg'}>
              <input
                type="radio"
                name="va-metric"
                value={m}
                checked={m === metric}
                onChange={() => setMetric(m)}
              />
              {METRIC_LABELS[m]}
            </label>
          ))}
        </fieldset>
      </header>

      <main className="va-main">
        {props.error && (
          <div className="va-error" role="alert">
            <strong>Import impossible.</strong> {props.error}
          </div>
        )}

        <p className="va-definition">
          <strong>{METRIC_LABELS[metric]}</strong> : {METRIC_DEFINITIONS[metric]} Taux calculé sur
          les seules réponses valides ; « — » signifie aucune réponse valide.
        </p>

        {report ? (
          <Dashboard report={report} metric={metric} />
        ) : (
          <section className="va-card va-empty">
            <h2>Aucune donnée chargée</h2>
            <p className="va-muted">
              Importez un fichier de réponses (JSON) ou chargez les données d’exemple pour afficher
              les taux.
            </p>
            <button type="button" className="va-btn va-btn-primary" onClick={props.loadSample}>
              Charger les données d’exemple
            </button>
          </section>
        )}

        <h2 className="va-section-title">Données et réglages</h2>
        <div className="va-bottom">
          {report && <QualityPanel report={report} />}
          <div className="va-stack">
            <AliasEditor
              brands={brands}
              aliases={props.aliases}
              setAliases={props.setAliases}
              resetAliases={props.resetAliases}
            />
            <ConfigSummary config={config} />
          </div>
        </div>
      </main>
    </div>
  )
}
