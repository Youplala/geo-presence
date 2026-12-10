import { type FormEvent, useState } from 'react'
import type { Aliases } from '../domain/analyze'
import { BrandChip } from './BrandLegend'

type Props = {
  brands: string[]
  aliases: Aliases
  onApply: (aliases: Aliases) => void
  onReset: () => void
}

/** One comma-separated field per brand; rates are recomputed when the aliases are applied. */
export function AliasEditor({ brands, aliases, onApply, onReset }: Props) {
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(brands.map((brand) => [brand, (aliases[brand] ?? []).join(', ')])),
  )

  const apply = (event: FormEvent) => {
    event.preventDefault()
    onApply(Object.fromEntries(brands.map((brand) => [brand, splitAliases(draft[brand] ?? '')])))
  }

  return (
    <section>
      <h2>Alias</h2>
      <p className="muted">
        Noms propres à une seule marque, séparés par des virgules. Une technologie partagée (OLED,
        QLED…) n’est jamais un alias.
      </p>
      <form className="aliases" onSubmit={apply}>
        {brands.map((brand) => (
          <label key={brand}>
            <span>
              <BrandChip brands={brands} brand={brand} /> {brand}
            </span>
            <input
              value={draft[brand] ?? ''}
              placeholder="aucun alias"
              onChange={(e) => setDraft({ ...draft, [brand]: e.target.value })}
            />
          </label>
        ))}
        <div className="row">
          <button type="submit" className="primary">
            Appliquer
          </button>
          <button type="button" onClick={onReset}>
            Réinitialiser
          </button>
        </div>
      </form>
    </section>
  )
}

const splitAliases = (text: string) =>
  text
    .split(',')
    .map((alias) => alias.trim())
    .filter(Boolean)
