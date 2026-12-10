import { describe, expect, it } from 'vitest'
import { addAlias, loadAliases } from './aliases'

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

  it('keeps the stored aliases of a brand that has no default (new competitor)', () => {
    const stored = JSON.stringify({ Samsung: ['Galaxy'], Hisense: ['ULED'] })
    expect(loadAliases(stored, defaults)).toEqual({
      Samsung: ['Galaxy'],
      Sony: ['Bravia'],
      Hisense: ['ULED'],
    })
  })

  it('uses the default of a brand missing from the stored value', () => {
    const stored = JSON.stringify({ Samsung: ['Galaxy'] })
    expect(loadAliases(stored, defaults)).toEqual({ Samsung: ['Galaxy'], Sony: ['Bravia'] })
  })
})

describe('addAlias', () => {
  it('adds a trimmed alias', () => {
    expect(addAlias(['Neo QLED'], '  The Frame ')).toEqual(['Neo QLED', 'The Frame'])
  })

  it('ignores an empty value and a duplicate, whatever its case', () => {
    expect(addAlias(['Neo QLED'], '   ')).toEqual(['Neo QLED'])
    expect(addAlias(['Neo QLED'], 'neo qled')).toEqual(['Neo QLED'])
  })
})
