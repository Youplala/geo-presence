import { useEffect, useState } from 'react'
import { METRICS, type Metric } from './domain/analyze'
import { AssistantCards } from './ui/AssistantCards'
import { buildColumnGroups } from './ui/columns'
import { DetailPanel } from './ui/DetailPanel'
import { PresenceMatrix } from './ui/PresenceMatrix'
import { Sidebar } from './ui/Sidebar'
import { TrendChart } from './ui/TrendChart'
import { METRIC_DEFINITIONS, METRIC_LABELS } from './ui/theme'
import { useGeoData } from './ui/useGeoData'
import './ui/app.css'

export function App() {
  const data = useGeoData()
  const [metric, setMetric] = useState<Metric>('presence')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const { report, config } = data
  const groups = report ? buildColumnGroups(report) : []
  // Disappears by itself if a new file no longer has the selected column.
  const selected = groups.flatMap((g) => g.columns).find((c) => c.key === selectedKey) ?? null
  const questionText = Object.fromEntries(config.questions.map((q) => [q.id, q.text]))
  // Escape closes the detail panel.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedKey(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const toggleColumn = (key: string) => setSelectedKey(key === selectedKey ? null : key)

  return (
    <div className="app">
      <header className="app-header">
        <h1>Suivi GEO</h1>
        <p className="muted">
          {config.client.name} · {config.market}
        </p>
        {report && (
          <p className="header-stats">
            <span>
              {report.weeks.length} semaine{report.weeks.length > 1 ? 's' : ''}
            </span>
            <span>{report.assistants.length} assistants</span>
            <span>{report.brands.length} marques</span>
            <span>{report.quality.records} enregistrements</span>
          </p>
        )}
      </header>
      <div className={selected ? 'layout has-detail' : 'layout'}>
        <Sidebar data={data} metric={metric} onMetricChange={setMetric} />
        <main className="main">
          {report ? (
            <>
              <PresenceMatrix
                report={report}
                groups={groups}
                metric={metric}
                selectedKey={selectedKey}
                onSelect={toggleColumn}
              />
              <TrendChart report={report} metric={metric} />
              <AssistantCards report={report} metric={metric} />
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
              <p className="muted">
                ou importez un fichier de réponses depuis le panneau de gauche
              </p>
            </div>
          )}
        </main>
        {report && selected && (
          <DetailPanel
            report={report}
            column={selected}
            metric={metric}
            questionText={questionText}
            onClose={() => setSelectedKey(null)}
          />
        )}
      </div>
    </div>
  )
}
