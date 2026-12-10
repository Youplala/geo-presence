import { brandColor } from './theme'

/** Small color square identifying a brand; the name is always written next to it. */
export function BrandChip({ brands, brand }: { brands: string[]; brand: string }) {
  return (
    <span className="chip" style={{ background: brandColor(brands, brand) }} aria-hidden="true" />
  )
}

export function BrandLegend({ brands }: { brands: string[] }) {
  return (
    <ul className="legend">
      {brands.map((brand, i) => (
        <li key={brand} className={i === 0 ? 'is-tracked' : undefined}>
          <BrandChip brands={brands} brand={brand} />
          {brand}
          {i === 0 && <span className="muted"> (marque suivie)</span>}
        </li>
      ))}
    </ul>
  )
}
