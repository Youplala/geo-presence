import { describe, expect, it } from 'vitest'
import aliases from '../../data/aliases.json'
import config from '../../data/config.json'
import oneWeek from '../../data/samples/1-une-semaine.json'
import edgeCases from '../../data/samples/2-cas-limites.json'
import missingField from '../../data/samples/4-champ-manquant.json'
import notAList from '../../data/samples/5-pas-une-liste.json'
import { analyze } from './analyze'

// Checks the outcomes documented in data/samples/README.md.
describe('sample import files', () => {
  it('1-une-semaine: a single complete week', () => {
    const report = analyze(config, oneWeek, aliases)
    expect(report.weeks.map((w) => w.label)).toEqual(['S45 · 02/11'])
    expect(report.cells.map((c) => c.valid)).toEqual([20, 20, 20])
    expect(report.quality.duplicates).toHaveLength(1)
  })

  it('2-cas-limites: every quality and detection rule', () => {
    const report = analyze(config, edgeCases, aliases)
    expect(report.weeks.map((w) => w.label)).toEqual(['S49 · 30/11', 'S50 · 07/12'])
    expect(report.quality.duplicates).toEqual([{ keptId: 'ex-01', ignoredIds: ['ex-02'] }])
    expect(report.quality.conflicts).toEqual([{ keptId: 'ex-04', ignoredIds: ['ex-03'] }])
    expect(report.quality.empty.map((e) => e.id)).toEqual(['ex-05'])
    expect(report.quality.rejected.map((r) => r.id)).toEqual(['ex-06', 'ex-07', 'ex-08'])
    const cell = (assistant: string, start: string) =>
      report.cells.find((c) => c.assistant === assistant && c.week.start === start)
    expect(cell('perplexity', '2026-11-30')?.brands.Sony.counts.mention).toBe(1)
    const lateChatgpt = cell('chatgpt', '2026-12-07')
    expect(lateChatgpt?.brands.LG.counts.mention).toBe(0)
    expect(lateChatgpt?.brands.TCL.counts).toEqual({ presence: 1, mention: 1, citation: 1 })
  })

  it('4-champ-manquant and 5-pas-une-liste: explicit errors', () => {
    expect(() => analyze(config, missingField, aliases)).toThrow(/r-0001.*collected_at/)
    expect(() => analyze(config, notAList, aliases)).toThrow(/liste de réponses/)
  })
})
