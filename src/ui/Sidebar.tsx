import type { ChangeEvent } from 'react'
import { METRICS, type Metric } from '../domain/analyze'
import { AliasEditor } from './AliasEditor'
import { BrandChip } from './BrandLegend'
import { QualityPanel } from './QualityPanel'
import { assistantLabel, METRIC_DEFINITIONS, METRIC_LABELS } from './theme'
import type { GeoData } from './useGeoData'

type Props = { data: GeoData; metric: Metric; onMetricChange: (metric: Metric) => void }

/** Left column: import, metric selector, aliases, configuration, data quality. */
export function Sidebar({ data, metric, onMetricChange }: Props) {
  const { config } = data
  const brands = [config.brand.name, ...config.competitors.map((c) => c.name)]

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) data.importFile(file)
    event.target.value = '' // lets the same file be imported again
  }

  return (
    <aside className="sidebar">
      <section>
        <h2>Import</h2>
        <label className="file-input">
          <input type="file" accept=".json,application/json" onChange={onFile} />
          Importer un fichier de réponses (JSON)…
        </label>
        <button type="button" onClick={data.loadSample}>
          Charger les données d’exemple
        </button>
        <p className="muted">
          {data.source ? (
            <>
              Source : <strong>{data.source}</strong>
            </>
          ) : (
            'Aucun fichier chargé.'
          )}
        </p>
        {data.error && (
          <p className="error" role="alert">
            {data.error}
          </p>
        )}
      </section>

      <section>
        <h2>Indicateur</h2>
        <div className="segmented" role="radiogroup" aria-label="Indicateur affiché">
          {METRICS.map((m) => (
            <label key={m} className={m === metric ? 'is-on' : undefined}>
              <input
                type="radio"
                name="metric"
                checked={m === metric}
                onChange={() => onMetricChange(m)}
              />
              {METRIC_LABELS[m]}
            </label>
          ))}
        </div>
        <p className="muted">{METRIC_DEFINITIONS[metric]}</p>
      </section>

      {/* The key resets the form fields whenever the saved aliases change (apply or reset). */}
      <AliasEditor
        key={JSON.stringify(data.aliases)}
        brands={brands}
        aliases={data.aliases}
        onApply={data.setAliases}
        onReset={data.resetAliases}
      />

      <section>
        <h2>Configuration</h2>
        <dl className="config">
          <dt>Marque suivie</dt>
          <dd>
            <BrandChip brands={brands} brand={config.brand.name} /> {config.brand.name}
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
        <p className="muted">En lecture seule.</p>
      </section>

      {data.report && <QualityPanel quality={data.report.quality} />}
    </aside>
  )
}
