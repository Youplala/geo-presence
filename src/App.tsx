import { useState } from 'react'
import type { Metric } from './domain/analyze'
import { AssistantCards } from './ui/AssistantCards'
import { buildColumnGroups } from './ui/columns'
import { DetailPanel } from './ui/DetailPanel'
import { PresenceMatrix } from './ui/PresenceMatrix'
import { Sidebar } from './ui/Sidebar'
import { TrendChart } from './ui/TrendChart'
import { assistantLabel } from './ui/theme'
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
  const toggleColumn = (key: string) => setSelectedKey(key === selectedKey ? null : key)

  return (
    <div className="app">
      <header className="app-header">
        <h1>Suivi GEO</h1>
        <p className="muted">
          {config.client.name} · {config.market}
        </p>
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
              <p>
                Suivi GEO mesure, semaine après semaine, la part des réponses des assistants IA (
                {config.assistants.map(assistantLabel).join(', ')}) où votre marque et ses
                concurrents sont présents.
              </p>
              <p className="muted">
                Pour commencer, importez un fichier de réponses ou chargez les données d’exemple
                dans le panneau de gauche.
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
