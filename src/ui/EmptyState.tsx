import { type ChangeEvent, type DragEvent, useState } from 'react'
import { METRICS } from '../domain/analyze'
import { AssistantBadge } from './AssistantBadge'
import { BrandChip } from './BrandLegend'
import { METRIC_DEFINITIONS, METRIC_LABELS } from './theme'
import type { GeoData } from './useGeoData'

/** First screen: what the tool measures, then two ways to start (drop/choose a file, or the sample). */
export function EmptyState({ data }: { data: GeoData }) {
  const { config } = data
  const brands = [config.brand.name, ...config.competitors.map((c) => c.name)]
  const [dragging, setDragging] = useState(false)

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0]
    if (picked) data.importFile(picked)
    event.target.value = ''
  }
  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    const dropped = event.dataTransfer.files[0]
    if (dropped) data.importFile(dropped)
  }

  return (
    <div className="empty">
      <h2>Où votre marque apparaît-elle dans les réponses des assistants IA ?</h2>
      <div className="empty-scope">
        <span>
          {brands.map((b, i) => (
            <span key={b} className={i === 0 ? 'scope-item is-tracked' : 'scope-item'}>
              <BrandChip brands={brands} brand={b} /> {b}
            </span>
          ))}
        </span>
        <span>
          {config.assistants.map((a) => (
            <span key={a} className="scope-item">
              <AssistantBadge assistant={a} />
            </span>
          ))}
        </span>
      </div>

      {data.error && (
        <p className="error" role="alert">
          Import impossible : {data.error}
        </p>
      )}

      <div className="empty-actions">
        <label
          className={dragging ? 'dropzone is-dragging' : 'dropzone'}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input type="file" accept=".json,application/json" onChange={onFile} hidden />
          <span className="dropzone-icon" aria-hidden="true">
            ⇪
          </span>
          <strong>Importer un fichier de réponses</strong>
          <span className="muted">Glissez un fichier JSON ici ou cliquez pour le choisir</span>
        </label>
        <button type="button" className="sample-card" onClick={data.loadSample}>
          <span className="dropzone-icon" aria-hidden="true">
            ▦
          </span>
          <strong>Charger les données d’exemple</strong>
          <span className="muted">
            {config.questions.length} questions · {config.assistants.length} assistants · novembre
            2026
          </span>
        </button>
      </div>

      <ul className="empty-concepts">
        {METRICS.map((m) => (
          <li key={m}>
            <strong>{METRIC_LABELS[m]}</strong>
            <span>{METRIC_DEFINITIONS[m]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
