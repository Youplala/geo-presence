import { describe, expect, it } from 'vitest'
import { detect } from './detect'
import type { Brand } from './types'

const brands: Brand[] = [
  { name: 'Samsung', aliases: ['Neo QLED', 'The Frame'] },
  { name: 'LG', aliases: ['QNED'] },
  { name: 'Sony', aliases: ['Bravia'] },
  { name: 'TCL', aliases: [] },
]

const response = (answer: string | null, urls: string[] = []) => ({
  answer,
  sources: urls.map((url) => ({ title: 'Site officiel', url })),
})

describe('detect: mention', () => {
  it('detects a brand named in the answer text', () => {
    const result = detect(response('Samsung propose des téléviseurs QD-OLED.'), brands)
    expect(result.Samsung.mention).toBe(true)
    expect(result.LG.mention).toBe(false)
  })

  it('does not match a brand inside another word', () => {
    const result = detect(response("Un algorithme d'upscaling améliore l'image."), brands)
    expect(result.LG.mention).toBe(false)
  })

  it('ignores case', () => {
    const result = detect(response('SAMSUNG figure parmi les marques les plus vendues.'), brands)
    expect(result.Samsung.mention).toBe(true)
  })

  it('counts a company name such as "Samsung Electronics" as the brand', () => {
    const result = detect(response('Samsung Electronics met en avant ses dalles.'), brands)
    expect(result.Samsung.mention).toBe(true)
  })

  it('counts an alias as a mention of its brand', () => {
    const result = detect(response('Les Bravia sont souvent cités pour leurs couleurs.'), brands)
    expect(result.Sony.mention).toBe(true)
  })

  it('stops counting an alias once it is removed', () => {
    const withoutAlias = brands.map((b) => (b.name === 'Sony' ? { ...b, aliases: [] } : b))
    const result = detect(
      response('Les Bravia sont souvent cités pour leurs couleurs.'),
      withoutAlias,
    )
    expect(result.Sony.mention).toBe(false)
  })

  it('never counts a shared technology as a mention', () => {
    const result = detect(response("Le Mini LED et l'OLED ont chacun leurs forces."), brands)
    expect(Object.values(result).some((d) => d.mention)).toBe(false)
  })
})

describe('detect: citation', () => {
  it("counts a source on the brand's own website, whatever its title", () => {
    const result = detect(
      response('Voici quelques conseils.', ['https://www.samsung.com/fr/tvs/']),
      brands,
    )
    expect(result.Samsung.citation).toBe(true)
    expect(result.Samsung.mention).toBe(false)
  })

  it('does not count a third-party source as a citation of any brand', () => {
    const result = detect(
      response('Samsung est cité.', ['https://www.rtings.com/tv/reviews/best/tv']),
      brands,
    )
    expect(Object.values(result).some((d) => d.citation)).toBe(false)
  })

  it('does not count a domain that only contains the brand name inside a word', () => {
    const result = detect(response('Texte.', ['https://www.blgshop.com/tv']), brands)
    expect(result.LG.citation).toBe(false)
  })
})

describe('detect: incomplete responses', () => {
  it('handles a response without answer text or sources', () => {
    const result = detect({ answer: null, sources: [] }, brands)
    expect(result.Samsung).toEqual({ mention: false, citation: false })
  })

  it('ignores a source with an invalid URL', () => {
    const result = detect(response('Texte.', ['pas une url']), brands)
    expect(result.Samsung.citation).toBe(false)
  })
})
