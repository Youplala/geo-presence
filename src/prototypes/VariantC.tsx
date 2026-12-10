import { type ChangeEvent, type CSSProperties, useState } from 'react'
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
import type { BrandStats, Metric, Report } from '../domain/analyze'
import type { CalendarWeek } from '../domain/week'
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
import './VariantC.css'

// PROTOTYPE — throwaway. Variant C: « Matrice d'analyse ».
export const name = 'Matrice d’analyse'

const METRIC_ORDER: Metric[] = ['presence', 'mention', 'citation']
const ALL = '__all__'

/** Single-hue sequential blue ramp (dataviz palette, steps 100 → 700), 5 classes of 20 points. */
const RAMP = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e']
const RAMP_EDGES = [0, 20, 40, 60, 80, 100]
const rampIndex = (rate: number) => Math.min(RAMP.length - 1, Math.floor(rate * RAMP.length))

/** One column of the matrix: an assistant (or all of them) × a calendar week. */
type Column = {
  key: string
  assistant: string
  week: CalendarWeek
  valid: number
  expected: number
  missingQuestions: string[]
  brands: Record<string, BrandStats>
}

const columnLabel = (assistant: string) =>
  assistant === ALL ? 'Tous assistants' : assistantLabel(assistant)

function buildGroups(report: Report): { assistant: string; columns: Column[] }[] {
  const combined = {
    assistant: ALL,
    columns: report.combined.map((c) => ({
      key: `${ALL}|${c.week.start}`,
      assistant: ALL,
      week: c.week,
      valid: c.valid,
      expected: c.expected,
      missingQuestions: [],
      brands: c.brands,
    })),
  }
  const perAssistant = report.assistants.map((assistant) => ({
    assistant,
    columns: report.weeks.map((week) => {
      const cell = report.cells.find(
        (c) => c.assistant === assistant && c.week.start === week.start,
      )
      return {
        key: `${assistant}|${week.start}`,
        assistant,
        week,
        valid: cell?.valid ?? 0,
        expected: cell?.expected ?? 0,
        missingQuestions: cell?.missingQuestions ?? [],
        brands: cell?.brands ?? {},
      }
    }),
  }))
  return [combined, ...perAssistant]
}

const weekNumber = (week: CalendarWeek) => week.label.split(' · ')[0]
const weekDay = (week: CalendarWeek) => week.label.split(' · ')[1] ?? ''

export function VariantC(props: GeoData) {
  const [metric, setMetric] = useState<Metric>('presence')
  const [selected, setSelected] = useState<string | null>(null)
  const [showCounts, setShowCounts] = useState(false)
  const { report } = props

  const groups = report ? buildGroups(report) : []
  const selectedColumn = groups.flatMap((g) => g.columns).find((c) => c.key === selected) ?? null

  return (
    <div className={`vc-shell ${selectedColumn ? 'vc-shell--detail' : ''}`}>
      <Sidebar {...props} metric={metric} setMetric={setMetric} />
      <main className="vc-main">
        {report ? (
          <Matrix
            report={report}
            groups={groups}
            metric={metric}
            selected={selected}
            onSelect={(key) => setSelected(key === selected ? null : key)}
            showCounts={showCounts}
            setShowCounts={setShowCounts}
          />
        ) : (
          <div className="vc-empty">
            <h1>Aucune donnée chargée</h1>
            <p>
              Importez un fichier de réponses ou chargez les données d’exemple depuis le panneau de
              gauche.
            </p>
            <button type="button" className="vc-btn vc-btn--primary" onClick={props.loadSample}>
              Charger les données d’exemple
            </button>
          </div>
        )}
      </main>
      {report && selectedColumn && (
        <DetailPanel
          report={report}
          column={selectedColumn}
          metric={metric}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ Sidebar */

function Sidebar(props: GeoData & { metric: Metric; setMetric: (m: Metric) => void }) {
  const { config, report, metric, setMetric } = props
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) props.importFile(file)
    e.target.value = ''
  }

  return (
    <aside className="vc-sidebar">
      <header className="vc-brandbar">
        <span className="vc-logo" aria-hidden>
          ▦
        </span>
        <div>
          <strong>Suivi GEO</strong>
          <small>Matrice d’analyse</small>
        </div>
      </header>

      <section className="vc-side-section">
        <h2>Import</h2>
        <label className="vc-file">
          <input type="file" accept=".json,application/json" onChange={onFile} />
          <span>Importer un fichier JSON…</span>
        </label>
        <button type="button" className="vc-btn" onClick={props.loadSample}>
          Charger les données d’exemple
        </button>
        <p className="vc-source">
          {props.source ? (
            <>
              Source : <strong>{props.source}</strong>
            </>
          ) : (
            'Aucun fichier chargé'
          )}
        </p>
        {props.error && (
          <p className="vc-error" role="alert">
            <span aria-hidden>⛔</span> {props.error}
          </p>
        )}
      </section>

      <section className="vc-side-section">
        <h2>Indicateur</h2>
        <div className="vc-segmented" role="radiogroup" aria-label="Indicateur affiché">
          {METRIC_ORDER.map((m) => (
            <label key={m} className={m === metric ? 'vc-seg vc-seg--on' : 'vc-seg'}>
              <input
                type="radio"
                name="vc-metric"
                value={m}
                checked={m === metric}
                onChange={() => setMetric(m)}
              />
              {METRIC_LABELS[m]}
            </label>
          ))}
        </div>
        <p className="vc-hint">{METRIC_DEFINITIONS[metric]}</p>
      </section>

      {report && <QualitySection report={report} />}

      <AliasEditor key={JSON.stringify(props.aliases)} {...props} />

      <section className="vc-side-section">
        <h2>Configuration</h2>
        <dl className="vc-config">
          <dt>Marque suivie</dt>
          <dd>
            <Chip brands={[config.brand.name]} brand={config.brand.name} /> {config.brand.name}
          </dd>
          <dt>Concurrents</dt>
          <dd>{config.competitors.map((c) => c.name).join(', ')}</dd>
          <dt>Assistants</dt>
          <dd>{config.assistants.map(assistantLabel).join(', ')}</dd>
          <dt>Questions</dt>
          <dd>{config.questions.length} par assistant et par semaine</dd>
          <dt>Marché</dt>
          <dd>{config.market}</dd>
        </dl>
        <p className="vc-hint">Configuration en lecture seule.</p>
      </section>
    </aside>
  )
}

function Chip({ brands, brand }: { brands: string[]; brand: string }) {
  return <span className="vc-chip" style={{ background: brandColor(brands, brand) }} aria-hidden />
}

function AliasEditor(props: GeoData) {
  const brands = [props.config.brand.name, ...props.config.competitors.map((c) => c.name)]
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(brands.map((b) => [b, (props.aliases[b] ?? []).join(', ')])),
  )
  const apply = () =>
    props.setAliases(
      Object.fromEntries(
        brands.map((b) => [
          b,
          (draft[b] ?? '')
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean),
        ]),
      ),
    )

  return (
    <section className="vc-side-section">
      <h2>Alias</h2>
      <p className="vc-hint">
        Noms propres à une seule marque, séparés par des virgules. Une technologie partagée (OLED,
        QLED…) n’est jamais un alias.
      </p>
      <form
        className="vc-aliases"
        onSubmit={(e) => {
          e.preventDefault()
          apply()
        }}
      >
        {brands.map((b) => (
          <label key={b} className="vc-alias">
            <span>
              <Chip brands={brands} brand={b} /> {b}
            </span>
            <input
              value={draft[b] ?? ''}
              placeholder="aucun alias"
              onChange={(e) => setDraft({ ...draft, [b]: e.target.value })}
            />
          </label>
        ))}
        <div className="vc-row">
          <button type="submit" className="vc-btn vc-btn--primary">
            Appliquer
          </button>
          <button type="button" className="vc-btn vc-btn--ghost" onClick={props.resetAliases}>
            Réinitialiser
          </button>
        </div>
      </form>
    </section>
  )
}

function QualitySection({ report }: { report: Report }) {
  const q = report.quality
  const items: { label: string; ids: string[] }[] = [
    {
      label: 'Doublons',
      ids: q.duplicates.flatMap((d) => d.ignoredIds.map((id) => `${id} (doublon de ${d.keptId})`)),
    },
    {
      label: 'Conflits',
      ids: q.conflicts.flatMap((d) =>
        d.ignoredIds.map((id) => `${id} (ignoré, ${d.keptId} conservé)`),
      ),
    },
    { label: 'Collectes en échec', ids: q.failed.map((f) => `${f.id} — ${f.error}`) },
    { label: 'Réponses vides', ids: q.empty },
    {
      label: 'Réponses manquantes',
      ids: q.missing.map((m) => `${assistantLabel(m.assistant)} · ${m.week} · ${m.questionId}`),
    },
    { label: 'Hors configuration', ids: q.rejected.map((r) => `${r.id} — ${r.reason}`) },
  ]
  return (
    <section className="vc-side-section">
      <h2>Qualité des données</h2>
      <p className="vc-records">
        <strong>{q.records}</strong> enregistrements lus
      </p>
      <ul className="vc-quality">
        {items.map((item) => (
          <li key={item.label}>
            <details>
              <summary>
                <span>{item.label}</span>
                <span className={item.ids.length ? 'vc-count vc-count--warn' : 'vc-count'}>
                  {item.ids.length > 0 && <span aria-hidden>⚠ </span>}
                  {item.ids.length}
                </span>
              </summary>
              {item.ids.length ? (
                <ul className="vc-ids">
                  {item.ids.map((id) => (
                    <li key={id}>{id}</li>
                  ))}
                </ul>
              ) : (
                <p className="vc-hint">Aucun signalement.</p>
              )}
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------- Matrix */

type Hover = { x: number; y: number; brand: string; column: Column }

function Matrix(props: {
  report: Report
  groups: { assistant: string; columns: Column[] }[]
  metric: Metric
  selected: string | null
  onSelect: (key: string) => void
  showCounts: boolean
  setShowCounts: (v: boolean) => void
}) {
  const { report, groups, metric, selected, onSelect, showCounts } = props
  const [hover, setHover] = useState<Hover | null>(null)
  const tracked = report.brands[0]
  const metricName = METRIC_LABELS[metric].toLowerCase()

  return (
    <div className="vc-matrix-wrap">
      <header className="vc-main-head">
        <div>
          <h1>Taux de {metricName} par marque, assistant et semaine calendaire</h1>
          <p className="vc-sub">
            {METRIC_DEFINITIONS[metric]} Part des réponses valides. La colonne « Tous assistants »
            est le taux combiné (total des réponses avec {metricName} ÷ total des réponses valides).
          </p>
        </div>
        <label className="vc-toggle">
          <input
            type="checkbox"
            checked={showCounts}
            onChange={(e) => props.setShowCounts(e.target.checked)}
          />
          Afficher les effectifs
        </label>
      </header>

      <div className="vc-legend">
        <span className="vc-legend-title">Taux de {metricName}</span>
        <span className="vc-ramp">
          {RAMP.map((c, i) => (
            <span key={c} className="vc-ramp-step" style={{ background: c }}>
              <span className="vc-ramp-tick">{RAMP_EDGES[i]}</span>
            </span>
          ))}
          <span className="vc-ramp-end">100 %</span>
        </span>
        <span className="vc-legend-item">
          <span className="vc-swatch vc-swatch--none">—</span> aucune réponse valide
        </span>
        <span className="vc-legend-item">
          <span className="vc-swatch vc-swatch--hatch" /> <span aria-hidden>⚠</span> semaine
          incomplète (réponses valides / attendues)
        </span>
        <span className="vc-legend-item vc-hint">
          Cliquez sur une colonne pour le détail mention / citation.
        </span>
      </div>

      <div className="vc-scroll">
        <table className="vc-matrix">
          <thead>
            <tr>
              <th className="vc-corner" rowSpan={2} scope="col">
                Marque
              </th>
              {groups.map((g) => (
                <th
                  key={g.assistant}
                  colSpan={g.columns.length}
                  scope="colgroup"
                  className={g.assistant === ALL ? 'vc-group vc-group--all' : 'vc-group'}
                >
                  {columnLabel(g.assistant)}
                  {g.assistant === ALL && <small> · taux combiné</small>}
                </th>
              ))}
            </tr>
            <tr>
              {groups.flatMap((g) =>
                g.columns.map((col, i) => {
                  const incomplete = isIncomplete(col.valid, col.expected)
                  const cls = [
                    'vc-colhead',
                    incomplete && 'vc-colhead--incomplete',
                    i === 0 && 'vc-first',
                    col.key === selected && 'vc-colhead--selected',
                  ]
                    .filter(Boolean)
                    .join(' ')
                  return (
                    <th key={col.key} scope="col" className={cls}>
                      <button
                        type="button"
                        onClick={() => onSelect(col.key)}
                        aria-pressed={col.key === selected}
                        title={`${columnLabel(col.assistant)} · ${col.week.label} : ${formatCoverage(col.valid, col.expected)} réponses valides`}
                      >
                        <span className="vc-wk">{weekNumber(col.week)}</span>
                        <span className="vc-day">{weekDay(col.week)}</span>
                        <span className="vc-cov">
                          {incomplete && (
                            <span className="vc-warn" title="semaine incomplète">
                              ⚠{' '}
                            </span>
                          )}
                          {formatCoverage(col.valid, col.expected)}
                        </span>
                      </button>
                    </th>
                  )
                }),
              )}
            </tr>
          </thead>
          <tbody>
            {report.brands.map((brand) => (
              <tr key={brand} className={brand === tracked ? 'vc-tracked' : undefined}>
                <th scope="row" className="vc-rowhead">
                  <Chip brands={report.brands} brand={brand} />
                  <span className="vc-brandname">{brand}</span>
                  {brand === tracked && <span className="vc-tag">suivie</span>}
                </th>
                {groups.flatMap((g) =>
                  g.columns.map((col, i) => {
                    const stats = col.brands[brand]
                    const rate = stats?.rates[metric] ?? null
                    const incomplete = isIncomplete(col.valid, col.expected)
                    const idx = rate === null ? -1 : rampIndex(rate)
                    const style: CSSProperties =
                      idx < 0
                        ? {}
                        : { backgroundColor: RAMP[idx], color: idx >= 2 ? '#ffffff' : COLORS.text }
                    const cls = [
                      'vc-cell',
                      rate === null && 'vc-cell--none',
                      incomplete && 'vc-cell--incomplete',
                      i === 0 && 'vc-first',
                      col.key === selected && 'vc-cell--selected',
                    ]
                      .filter(Boolean)
                      .join(' ')
                    const show = (e: { currentTarget: Element }) => {
                      const r = e.currentTarget.getBoundingClientRect()
                      setHover({ x: r.left + r.width / 2, y: r.top, brand, column: col })
                    }
                    return (
                      <td key={col.key} className={cls} style={style}>
                        <button
                          type="button"
                          onClick={() => onSelect(col.key)}
                          onMouseEnter={show}
                          onFocus={show}
                          onMouseLeave={() => setHover(null)}
                          onBlur={() => setHover(null)}
                        >
                          <span
                            className="vc-rate"
                            style={idx >= 0 ? { backgroundColor: RAMP[idx] } : undefined}
                          >
                            {formatRate(rate)}
                          </span>
                          {showCounts && stats && (
                            <span className="vc-n">
                              {stats.counts[metric]}/{col.valid}
                            </span>
                          )}
                        </button>
                      </td>
                    )
                  }),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hover && <CellTooltip hover={hover} report={report} metric={metric} />}
    </div>
  )
}

function CellTooltip({ hover, report, metric }: { hover: Hover; report: Report; metric: Metric }) {
  const { column, brand } = hover
  const stats = column.brands[brand]
  const incomplete = isIncomplete(column.valid, column.expected)
  return (
    <div className="vc-tooltip" style={{ left: hover.x, top: hover.y }} role="tooltip">
      <div className="vc-tt-value">{formatRate(stats?.rates[metric] ?? null)}</div>
      <div className="vc-tt-line">
        <span className="vc-tt-key" style={{ background: brandColor(report.brands, brand) }} />
        {brand} · {METRIC_LABELS[metric].toLowerCase()}
      </div>
      <div className="vc-tt-muted">
        {columnLabel(column.assistant)} · {column.week.label}
      </div>
      <div className="vc-tt-muted">
        {stats?.counts[metric] ?? 0} réponses sur {column.valid} valides · couverture{' '}
        {formatCoverage(column.valid, column.expected)}
      </div>
      {incomplete && <div className="vc-tt-warn">⚠ Semaine incomplète : moins comparable</div>}
    </div>
  )
}

/* ------------------------------------------------------------- Detail panel */

type Row = {
  brand: string
  mention: number | null
  citation: number | null
  stats: BrandStats | undefined
}

function DetailPanel(props: {
  report: Report
  column: Column
  metric: Metric
  onClose: () => void
}) {
  const { report, column, metric } = props
  const incomplete = isIncomplete(column.valid, column.expected)
  const rows: Row[] = report.brands.map((brand) => {
    const stats = column.brands[brand]
    return {
      brand,
      mention: toPercent(stats?.rates.mention ?? null),
      citation: toPercent(stats?.rates.citation ?? null),
      stats,
    }
  })
  const fill = (brand: string) =>
    incomplete ? `url(#${hatchId(report.brands, brand)})` : brandColor(report.brands, brand)

  return (
    <aside className="vc-detail" aria-label="Détail de la colonne">
      <header className="vc-detail-head">
        <div>
          <p className="vc-eyebrow">
            {column.assistant === ALL ? 'Taux combiné · tous assistants' : 'Assistant'}
          </p>
          <h2>
            {columnLabel(column.assistant)} · {column.week.label}
          </h2>
        </div>
        <button type="button" className="vc-close" onClick={props.onClose} aria-label="Fermer">
          ×
        </button>
      </header>

      <div className={incomplete ? 'vc-coverage vc-coverage--warn' : 'vc-coverage'}>
        <span className="vc-coverage-n">{formatCoverage(column.valid, column.expected)}</span>
        <span>
          réponses valides
          {incomplete && (
            <>
              <br />
              <strong>⚠ Semaine incomplète</strong> : taux affichés tels quels, moins comparables.
            </>
          )}
        </span>
      </div>
      {column.missingQuestions.length > 0 && (
        <p className="vc-hint">
          Questions sans réponse valide : {column.missingQuestions.join(', ')}
        </p>
      )}

      <h3 className="vc-chart-title">Mention et citation par marque (0–100 %)</h3>
      <div className="vc-chart-legend">
        <span>
          <span className="vc-key vc-key--mention" /> Mention (barre pleine)
        </span>
        <span>
          <span className="vc-key vc-key--citation" /> Citation (barre claire)
        </span>
      </div>
      <svg className="vc-defs" aria-hidden="true" focusable="false">
        <HatchDefs brands={report.brands} />
      </svg>
      <div className="vc-chart">
        <ResponsiveContainer width="100%" height={report.brands.length * 64 + 40}>
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 4, right: 44, bottom: 4, left: 4 }}
            barGap={2}
            barCategoryGap={14}
          >
            <CartesianGrid horizontal={false} stroke={COLORS.grid} />
            <XAxis
              type="number"
              domain={RATE_DOMAIN}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v: number) => `${v} %`}
              tick={{ fill: COLORS.textSecondary, fontSize: 11 }}
              axisLine={{ stroke: '#c2c2c2' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="brand"
              width={74}
              tick={{ fill: COLORS.text, fontSize: 12 }}
              axisLine={{ stroke: '#c2c2c2' }}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(11,11,11,0.04)' }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as Row | undefined
                if (!active || !row) return null
                return <DetailTooltip row={row} column={column} report={report} />
              }}
            />
            <Bar
              dataKey="mention"
              name="Mention"
              barSize={14}
              isAnimationActive={false}
              radius={[0, 4, 4, 0]}
            >
              {rows.map((r) => (
                <Cell key={r.brand} fill={fill(r.brand)} />
              ))}
              <LabelList
                dataKey="mention"
                position="right"
                formatter={(v) => formatRate(typeof v === 'number' ? v / 100 : null)}
                style={{ fill: COLORS.text, fontSize: 11 }}
              />
            </Bar>
            <Bar
              dataKey="citation"
              name="Citation"
              barSize={14}
              isAnimationActive={false}
              radius={[0, 4, 4, 0]}
            >
              {rows.map((r) => (
                <Cell key={r.brand} fill={fill(r.brand)} fillOpacity={0.45} />
              ))}
              <LabelList
                dataKey="citation"
                position="right"
                formatter={(v) => formatRate(typeof v === 'number' ? v / 100 : null)}
                style={{ fill: COLORS.textSecondary, fontSize: 11 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h3 className="vc-chart-title">Valeurs exactes</h3>
      <table className="vc-exact">
        <thead>
          <tr>
            <th scope="col">Marque</th>
            {METRIC_ORDER.map((m) => (
              <th key={m} scope="col" className={m === metric ? 'vc-exact-on' : undefined}>
                {METRIC_LABELS[m]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.brand} className={r.brand === report.brands[0] ? 'vc-tracked' : undefined}>
              <th scope="row">
                <Chip brands={report.brands} brand={r.brand} /> {r.brand}
              </th>
              {METRIC_ORDER.map((m) => (
                <td key={m} className={m === metric ? 'vc-exact-on' : undefined}>
                  <strong>{formatRate(r.stats?.rates[m] ?? null)}</strong>
                  <small>
                    {r.stats?.counts[m] ?? 0}/{column.valid}
                  </small>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="vc-hint">
        Effectifs : réponses avec l’événement / réponses valides (couverture{' '}
        {formatCoverage(column.valid, column.expected)}).
      </p>
    </aside>
  )
}

function DetailTooltip({ row, column, report }: { row: Row; column: Column; report: Report }) {
  const s = row.stats
  return (
    <div className="vc-tooltip vc-tooltip--static">
      <div className="vc-tt-line">
        <span className="vc-tt-key" style={{ background: brandColor(report.brands, row.brand) }} />
        <strong>{row.brand}</strong>
      </div>
      {(['mention', 'citation'] as Metric[]).map((m) => (
        <div key={m} className="vc-tt-row">
          <strong>{formatRate(s?.rates[m] ?? null)}</strong>
          <span className="vc-tt-muted">
            {METRIC_LABELS[m]} · {s?.counts[m] ?? 0}/{column.valid}
          </span>
        </div>
      ))}
      <div className="vc-tt-muted">
        Couverture {formatCoverage(column.valid, column.expected)}
        {isIncomplete(column.valid, column.expected) && ' · ⚠ semaine incomplète'}
      </div>
    </div>
  )
}
