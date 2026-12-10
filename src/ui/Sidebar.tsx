import type { ChangeEvent } from 'react'
import { METRICS, type Metric, type QualityReport } from '../domain/analyze'
import { BrandChip } from './BrandLegend'
import { METRIC_DEFINITIONS, METRIC_LABELS } from './theme'
import type { GeoData } from './useGeoData'

type Props = {
  data: GeoData
  metric: Metric
  onMetricChange: (metric: Metric) => void
  focus: string | null
  onClearFocus: () => void
  onOpenQuality: () => void
  onOpenSettings: () => void
}

/** Slim left column: data, metric, highlighted brand, data quality, settings. */
export function Sidebar(props: Props) {
  const { data, metric, focus } = props
  const brands = [data.config.brand.name, ...data.config.competitors.map((c) => c.name)]
  const issues = data.report ? countIssues(data.report.quality) : null

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0]
    if (picked) data.importFile(picked)
    event.target.value = '' // lets the same file be imported again
  }

  return (
    <aside className="sidebar">
      {data.report && (
        <section>
          <h2>Données</h2>
          <p className="source" title={data.source ?? undefined}>
            {data.source}
          </p>
          <label className="button">
            <input type="file" accept=".json,application/json" onChange={onFile} hidden />
            Importer un autre fichier
          </label>
        </section>
      )}

      {data.report && (
        <section>
          <h2>Indicateur</h2>
          <div className="segmented vertical" role="radiogroup" aria-label="Indicateur affiché">
            {METRICS.map((m) => (
              <label key={m} className={m === metric ? 'is-on' : undefined}>
                <input
                  type="radio"
                  name="metric"
                  checked={m === metric}
                  onChange={() => props.onMetricChange(m)}
                />
                {METRIC_LABELS[m]}
              </label>
            ))}
          </div>
          <p className="muted">{METRIC_DEFINITIONS[metric]}</p>
          {focus && (
            <button type="button" className="focus-chip" onClick={props.onClearFocus}>
              <BrandChip brands={brands} brand={focus} /> {focus} en avant ×
            </button>
          )}
        </section>
      )}

      {issues !== null && (
        <section>
          <h2>Qualité</h2>
          <button
            type="button"
            className={issues ? 'quality-badge has-issues' : 'quality-badge'}
            onClick={props.onOpenQuality}
          >
            {issues ? `⚠ ${issues} signalement${issues > 1 ? 's' : ''}` : '✓ Données complètes'}
          </button>
        </section>
      )}

      <section className="sidebar-bottom">
        <button type="button" onClick={props.onOpenSettings}>
          ⚙ Configuration
        </button>
      </section>
    </aside>
  )
}

/** Data-quality signals: ignored duplicates and conflicts, failures, empties, missing, rejected. */
export function countIssues(q: QualityReport) {
  return (
    q.duplicates.reduce((n, d) => n + d.ignoredIds.length, 0) +
    q.conflicts.reduce((n, c) => n + c.ignoredIds.length, 0) +
    q.failed.length +
    q.empty.length +
    q.missing.length +
    q.rejected.length
  )
}
