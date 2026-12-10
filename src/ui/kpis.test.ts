import { describe, expect, it } from 'vitest'
import aliases from '../../data/aliases.json'
import config from '../../data/config.json'
import responses from '../../data/responses.json'
import { analyze } from '../domain/analyze'
import { trackedSummary } from './kpis'

// Expected values read from the presence matrix of the provided dataset (week of 23/11).
const report = analyze(config, responses, aliases)

describe('trackedSummary', () => {
  it('summarises the tracked brand for the latest week', () => {
    const summary = trackedSummary(report, 'presence')
    expect(summary?.brand).toBe('Samsung')
    expect(summary?.weekLabel).toBe('S48 · 23/11')
    expect(summary?.ratePercent).toBe(70)
    expect(summary?.deltaPoints).toBe(19) // 51 % the week before
    expect(summary?.rank).toBe(1)
    expect(summary?.best).toEqual({ assistant: 'perplexity', ratePercent: 79 })
    expect(summary?.worst).toEqual({ assistant: 'gemini', ratePercent: 57 })
  })

  it('ranks every brand and lists every assistant for the latest week', () => {
    const summary = trackedSummary(report, 'presence')
    expect(summary?.ranking.map((r) => [r.brand, r.ratePercent])).toEqual([
      ['Samsung', 70],
      ['LG', 53],
      ['Sony', 47],
      ['TCL', 36],
    ])
    expect(summary?.byAssistant.map((a) => a.assistant)).toEqual([
      'perplexity',
      'chatgpt',
      'gemini',
    ])
    expect(summary?.trend).toEqual([60, 71, 51, 70])
  })

  it('gives mention and citation of the tracked brand for the same week', () => {
    const summary = trackedSummary(report, 'presence')
    expect(summary?.mentionPercent).toBe(70)
    expect(summary?.citationPercent).toBe(28)
  })
})
