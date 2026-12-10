import { describe, expect, it } from 'vitest'
import { loadAliases } from './aliases'

const defaults = { Samsung: ['Neo QLED'], Sony: ['Bravia'] }

describe('loadAliases', () => {
  it('returns the defaults when nothing is stored', () => {
    expect(loadAliases(null, defaults)).toEqual(defaults)
  })

  it('returns the stored aliases when they are valid', () => {
    const stored = JSON.stringify({ Samsung: ['Galaxy'], Sony: [] })
    expect(loadAliases(stored, defaults)).toEqual({ Samsung: ['Galaxy'], Sony: [] })
  })

  it('falls back to the defaults when the stored value is corrupted', () => {
    expect(loadAliases('{not json', defaults)).toEqual(defaults)
    expect(loadAliases(JSON.stringify({ Samsung: 'Galaxy' }), defaults)).toEqual(defaults)
  })

  it('uses the default of a brand missing from the stored value', () => {
    const stored = JSON.stringify({ Samsung: ['Galaxy'] })
    expect(loadAliases(stored, defaults)).toEqual({ Samsung: ['Galaxy'], Sony: ['Bravia'] })
  })
})
