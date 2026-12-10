import { useEffect, useState } from 'react'
import { METRICS, type Metric } from './domain/analyze'
import { AssistantCards } from './ui/AssistantCards'
import { buildColumnGroups } from './ui/columns'
import { DetailPanel } from './ui/DetailPanel'
import { Drawer } from './ui/Drawer'
import { KpiBanner } from './ui/KpiBanner'
import { PresenceMatrix } from './ui/PresenceMatrix'
import { QualityPanel } from './ui/QualityPanel'
import { SettingsPanel } from './ui/SettingsPanel'
import { Sidebar } from './ui/Sidebar'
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

  return (
    <div className="app">
      <header className="app-header">
        <h1>Suivi GEO</h1>
        <p className="muted">
          {config.client.name} · {config.market}
        </p>
      </header>

      <div className="layout">
        <Sidebar
          data={data}
          metric={metric}
          onMetricChange={setMetric}
          focus={focus}
          onClearFocus={() => setFocus(null)}
          onOpenQuality={() => setPanel('quality')}
          onOpenSettings={() => setPanel('settings')}
        />
        <main className="main">
          {report ? (
            <>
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
              <p className="muted">ou « Importer un fichier » dans la colonne de gauche</p>
            </div>
          )}
        </main>
      </div>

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
