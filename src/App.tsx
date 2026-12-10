import { useEffect, useState } from 'react'
import { PrototypeSwitcher } from './prototypes/PrototypeSwitcher'
import * as A from './prototypes/VariantA'
import * as B from './prototypes/VariantB'
import * as C from './prototypes/VariantC'
import { useGeoData } from './ui/useGeoData'

// PROTOTYPE — three UI variants of the dashboard on the same route, switchable with ?variant=.
const VARIANTS = { A: A.VariantA, B: B.VariantB, C: C.VariantC }
const NAMES = { A: A.name, B: B.name, C: C.name }
type Key = keyof typeof VARIANTS

const readVariant = (): Key => {
  const v = new URLSearchParams(window.location.search).get('variant')
  return v === 'B' || v === 'C' ? v : 'A'
}

export function App() {
  const data = useGeoData()
  const [variant, setVariant] = useState<Key>(readVariant)
  const { loadSample } = data

  // Prototype convenience: start with the sample data so variants can be compared at once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: load the sample once, on mount
  useEffect(() => {
    loadSample()
  }, [])

  const change = (key: string) => {
    const next = key as Key
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState(null, '', url)
    setVariant(next)
  }

  const View = VARIANTS[variant]
  return (
    <>
      <View {...data} />
      <PrototypeSwitcher
        variants={(Object.keys(VARIANTS) as Key[]).map((key) => ({ key, name: NAMES[key] }))}
        current={variant}
        onChange={change}
      />
    </>
  )
}
