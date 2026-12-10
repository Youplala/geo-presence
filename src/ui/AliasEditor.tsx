import { type KeyboardEvent, useState } from 'react'
import { addAlias } from '../domain/aliases'
import type { Aliases } from '../domain/analyze'
import { BrandChip } from './BrandLegend'

type Props = {
  brands: string[]
  aliases: Aliases
  onChange: (aliases: Aliases) => void
  onReset: () => void
}

/** Aliases as removable pills, one row per brand; every change recomputes the rates at once. */
export function AliasEditor({ brands, aliases, onChange, onReset }: Props) {
  const update = (brand: string, next: string[]) => onChange({ ...aliases, [brand]: next })

  return (
    <section>
      <h2>Alias</h2>
      <p className="muted">
        Noms propres à une seule marque. Une technologie partagée (OLED, QLED…) n’est jamais un
        alias.
      </p>
      <div className="aliases">
        {brands.map((brand) => (
          <BrandAliases
            key={brand}
            brands={brands}
            brand={brand}
            aliases={aliases[brand] ?? []}
            onChange={(next) => update(brand, next)}
          />
        ))}
        <div className="row">
          <button type="button" onClick={onReset}>
            Revenir aux alias par défaut
          </button>
        </div>
      </div>
    </section>
  )
}

type BrandAliasesProps = {
  brands: string[]
  brand: string
  aliases: string[]
  onChange: (aliases: string[]) => void
}

function BrandAliases({ brands, brand, aliases, onChange }: BrandAliasesProps) {
  const [text, setText] = useState('')

  const add = () => {
    onChange(addAlias(aliases, text))
    setText('')
  }

  // Enter or a comma adds the alias being typed.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      add()
    }
  }

  return (
    <div className="alias-brand">
      <span className="alias-brand-name">
        <BrandChip brands={brands} brand={brand} /> {brand}
      </span>
      <ul className="pills">
        {aliases.map((alias) => (
          <li key={alias} className="pill">
            {alias}
            <button
              type="button"
              aria-label={`Retirer l’alias ${alias} de ${brand}`}
              onClick={() => onChange(aliases.filter((a) => a !== alias))}
            >
              ×
            </button>
          </li>
        ))}
        <li className="pill-input">
          <input
            value={text}
            placeholder={aliases.length ? 'Ajouter…' : 'Ajouter un alias…'}
            aria-label={`Ajouter un alias à ${brand}`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={add}
          />
        </li>
      </ul>
    </div>
  )
}
