import { AliasEditor } from './AliasEditor'
import { BrandChip } from './BrandLegend'
import { assistantLabel } from './theme'
import type { GeoData } from './useGeoData'

/** Settings drawer: aliases (editable) and the configuration (read only). */
export function SettingsPanel({ data }: { data: GeoData }) {
  const { config } = data
  const brands = [config.brand.name, ...config.competitors.map((c) => c.name)]
  return (
    <div className="panel-stack">
      <h2>Paramètres</h2>
      <AliasEditor
        brands={brands}
        aliases={data.aliases}
        onChange={data.setAliases}
        onReset={data.resetAliases}
      />
      <section>
        <h3>Configuration</h3>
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
        <p className="muted">Lecture seule : modifiez data/config.json.</p>
      </section>
    </div>
  )
}
