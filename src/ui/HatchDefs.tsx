import { brandColor, hatchId } from './theme'

/** SVG patterns for incomplete weeks: the brand color, hatched. Render inside a chart's <svg>. */
export function HatchDefs({ brands }: { brands: string[] }) {
  return (
    <defs>
      {brands.map((brand) => (
        <pattern
          key={brand}
          id={hatchId(brands, brand)}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="6" height="6" fill={brandColor(brands, brand)} opacity={0.35} />
          <line x1="0" y1="0" x2="0" y2="6" stroke={brandColor(brands, brand)} strokeWidth="3" />
        </pattern>
      ))}
    </defs>
  )
}
