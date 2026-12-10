import { brandColor } from './theme'

/** Small color square identifying a brand; the name is always written next to it. */
export function BrandChip({ brands, brand }: { brands: string[]; brand: string }) {
  return (
    <span className="chip" style={{ background: brandColor(brands, brand) }} aria-hidden="true" />
  )
}

type LegendProps = {
  brands: string[]
  focus?: string | null
  onFocus?: (brand: string) => void
}

/** Legend; clicking a brand highlights it in every view (clicking again clears it). */
export function BrandLegend({ brands, focus = null, onFocus }: LegendProps) {
  return (
    <ul className="legend">
      {brands.map((brand, i) => (
        <li
          key={brand}
          className={[i === 0 && 'is-tracked', focus && focus !== brand && 'is-dimmed']
            .filter(Boolean)
            .join(' ')}
        >
          <button
            type="button"
            className="legend-item"
            aria-pressed={focus === brand}
            onClick={() => onFocus?.(brand)}
          >
            <BrandChip brands={brands} brand={brand} />
            {brand}
            {i === 0 && <span className="muted"> (marque suivie)</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Opacity of a brand's marks when another brand is highlighted. */
export const focusOpacity = (focus: string | null | undefined, brand: string) =>
  focus && focus !== brand ? 0.15 : 1
