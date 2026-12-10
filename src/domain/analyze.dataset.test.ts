import { describe, expect, it } from 'vitest'
import config from '../../data/config.json'
import responses from '../../data/responses.json'
import { analyze } from './analyze'

// Expected values come from a manual inspection of the provided dataset (see the spec).
const aliases = { Samsung: ['Neo QLED', 'The Frame'], LG: ['QNED'], Sony: ['Bravia'], TCL: [] }
const report = analyze(config, responses, aliases)
const cell = (assistant: string, weekStart: string) =>
  report.cells.find((c) => c.assistant === assistant && c.week.start === weekStart)

describe('analyze on the provided dataset', () => {
  it('reads every record', () => {
    expect(report.quality.records).toBe(242)
    expect(report.quality.rejected).toEqual([])
  })

  it('finds four calendar weeks in Paris time', () => {
    expect(report.weeks.map((w) => w.label)).toEqual([
      'S45 · 02/11',
      'S46 · 09/11',
      'S47 · 16/11',
      'S48 · 23/11',
    ])
  })

  it('reports 8 exact duplicates and no conflict', () => {
    expect(report.quality.duplicates).toHaveLength(8)
    expect(report.quality.conflicts).toEqual([])
  })

  it('reports 4 timeouts and 1 empty answer', () => {
    expect(report.quality.failed.map((f) => f.id).sort()).toEqual([
      'r-0102',
      'r-0160',
      'r-0174',
      'r-0212',
    ])
    expect(report.quality.empty.map((e) => e.id)).toEqual(['r-0134'])
  })

  it('reports the 6 missing Gemini responses of the week of 23/11', () => {
    expect(report.quality.missing).toEqual(
      ['q15', 'q16', 'q17', 'q18', 'q19', 'q20'].map((questionId) => ({
        assistant: 'gemini',
        week: 'S48 · 23/11',
        questionId,
      })),
    )
    expect(cell('gemini', '2026-11-23')?.valid).toBe(14)
  })

  it('puts the Gemini responses collected on Sunday 15/11 around 23:00 UTC in the week of 16/11', () => {
    // 22 records, minus 2 duplicates, minus 1 timeout (r-0174)
    expect(cell('gemini', '2026-11-16')?.valid).toBe(19)
    // the week of 09/11 keeps its own 20 records, minus 1 timeout (r-0102)
    expect(cell('gemini', '2026-11-09')?.valid).toBe(19)
  })
})
