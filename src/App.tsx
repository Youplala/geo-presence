import { type ChangeEvent, useEffect, useState } from 'react'
import { METRICS, type Metric } from './domain/analyze'
import { AssistantCards } from './ui/AssistantCards'
import { buildColumnGroups } from './ui/columns'
import { DetailPanel } from './ui/DetailPanel'
import { Drawer } from './ui/Drawer'
import { KpiBanner } from './ui/KpiBanner'
import { PresenceMatrix } from './ui/PresenceMatrix'
import { QualityPanel } from './ui/QualityPanel'
import { SettingsPanel } from './ui/SettingsPanel'
import { TrendChart } from './ui/TrendChart'
import { METRIC_DEFINITIONS, METRIC_LABELS } from './ui/theme'
import { useGeoData } from './ui/useGeoData'
import './ui/app.css'

type Panel = 'settings' | 'quality' | null

export function App() {
  const data = useGeoData()
  const [metric, setMetric] = useState<Metric>('presence')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const [focus, setFocus] = useState<string | null>(null)

  const { report, config } = data
  const columns = report ? buildColumnGroups(report).flatMap((g) => g.columns) : []
  const groups = report ? buildColumnGroups(report) : []
  // Disappears by itself if a new file no longer has the selected column.
  const selected = columns.find((c) => c.key === selectedKey) ?? null
  const questionText = Object.fromEntries(config.questions.map((q) => [q.id, q.text]))
  const issues = report ? countIssues(report.quality) : 0

  // Keyboard: Escape closes the open panel; ← → move the detail to the neighbouring column.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest('input, textarea')) return
      if (event.key === 'Escape') {
        if (panel) setPanel(null)
        else setSelectedKey(null)
      }
      if (selectedKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        const index = columns.findIndex((c) => c.key === selectedKey)
        const next = columns[index + (event.key === 'ArrowRight' ? 1 : -1)]
        if (next) setSelectedKey(next.key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const toggleColumn = (key: string) => setSelectedKey(key === selectedKey ? null : key)
  const toggleFocus = (brand: string) => setFocus(brand === focus ? null : brand)
  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0]
    if (picked) data.importFile(picked)
    event.target.value = '' // lets the same file be imported again
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Suivi GEO</h1>
        <p className="muted">
          {config.client.name} · {config.market}
        </p>
        <div className="header-actions">
          {data.source && <span className="source-chip">{data.source}</span>}
          <label className="button">
            <input type="file" accept=".json,application/json" onChange={onFile} />
            Importer un fichier
          </label>
          <button type="button" onClick={data.loadSample}>
            Données d’exemple
          </button>
          {report && (
            <button
              type="button"
              className={issues ? 'quality-badge has-issues' : 'quality-badge'}
              onClick={() => setPanel('quality')}
            >
              {issues ? `⚠ ${issues} signalements` : '✓ Données complètes'}
            </button>
          )}
          <button type="button" onClick={() => setPanel('settings')}>
            ⚙ Paramètres
          </button>
        </div>
      </header>

      <main className="main">
        {report ? (
          <>
            <div className="toolbar">
              <div className="segmented" role="radiogroup" aria-label="Indicateur affiché">
                {METRICS.map((m) => (
                  <label key={m} className={m === metric ? 'is-on' : undefined}>
                    <input
                      type="radio"
                      name="metric"
                      checked={m === metric}
                      onChange={() => setMetric(m)}
                    />
                    {METRIC_LABELS[m]}
                  </label>
                ))}
              </div>
              <span className="muted">{METRIC_DEFINITIONS[metric]}</span>
              {focus && (
                <button type="button" className="focus-chip" onClick={() => setFocus(null)}>
                  {focus} en avant ×
                </button>
              )}
            </div>
            <KpiBanner report={report} metric={metric} />
            <PresenceMatrix
              report={report}
              groups={groups}
              metric={metric}
              selectedKey={selectedKey}
              onSelect={toggleColumn}
              focus={focus}
              onFocus={toggleFocus}
            />
            <TrendChart report={report} metric={metric} focus={focus} onFocus={toggleFocus} />
            <AssistantCards report={report} metric={metric} focus={focus} onFocus={toggleFocus} />
          </>
        ) : (
          <div className="empty">
            {data.error && (
              <p className="error" role="alert">
                Import impossible : {data.error}
              </p>
            )}
            <h2>Où votre marque apparaît-elle dans les réponses des assistants IA ?</h2>
            <ul className="empty-concepts">
              {METRICS.map((m) => (
                <li key={m}>
                  <strong>{METRIC_LABELS[m]}</strong>
                  <span>{METRIC_DEFINITIONS[m]}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="primary big" onClick={data.loadSample}>
              Charger les données d’exemple
            </button>
            <p className="muted">ou « Importer un fichier » en haut à droite</p>
          </div>
        )}
      </main>

      {report && selected && !panel && (
        <Drawer label="Détail de la colonne" onClose={() => setSelectedKey(null)}>
          <DetailPanel
            report={report}
            column={selected}
            metric={metric}
            questionText={questionText}
          />
          <p className="muted hint">← → colonne voisine · Échap pour fermer</p>
        </Drawer>
      )}
      {panel === 'settings' && (
        <Drawer label="Paramètres" modal onClose={() => setPanel(null)}>
          <SettingsPanel data={data} />
        </Drawer>
      )}
      {panel === 'quality' && report && (
        <Drawer label="Qualité des données" modal onClose={() => setPanel(null)}>
          <QualityPanel quality={report.quality} />
        </Drawer>
      )}
    </div>
  )
}

/** Number of data-quality signals: ignored duplicates and conflicts, failures, empties, missing, rejected. */
function countIssues(q: NonNullable<ReturnType<typeof useGeoData>['report']>['quality']) {
  return (
    q.duplicates.reduce((n, d) => n + d.ignoredIds.length, 0) +
    q.conflicts.reduce((n, c) => n + c.ignoredIds.length, 0) +
    q.failed.length +
    q.empty.length +
    q.missing.length +
    q.rejected.length
  )
}
