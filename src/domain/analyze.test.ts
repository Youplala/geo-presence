import { describe, expect, it } from 'vitest'
import { analyze, type Config } from './analyze'
import type { RawResponse } from './types'

const config: Config = {
  brand: { name: 'Samsung' },
  competitors: [{ name: 'LG' }],
  assistants: ['chatgpt', 'gemini'],
  questions: [{ id: 'q01' }, { id: 'q02' }],
}
const aliases = { Samsung: [], LG: [] }

let nextId = 0
const record = (overrides: Partial<RawResponse> = {}): RawResponse => ({
  id: `r-${++nextId}`,
  collected_at: '2026-11-02T09:00:00Z',
  assistant: 'chatgpt',
  question_id: 'q01',
  answer: 'Samsung propose de bons téléviseurs.',
  sources: [],
  ...overrides,
})

const cell = (report: ReturnType<typeof analyze>, assistant: string, weekStart: string) => {
  const found = report.cells.find((c) => c.assistant === assistant && c.week.start === weekStart)
  if (!found) throw new Error(`no cell for ${assistant} ${weekStart}`)
  return found
}

describe('analyze: rates per assistant and calendar week', () => {
  it('computes presence, mention and citation rates over valid responses', () => {
    const report = analyze(
      config,
      [
        record({ question_id: 'q01', answer: 'Samsung et LG.' }),
        record({
          question_id: 'q02',
          answer: 'Aucune marque.',
          sources: [{ title: 'Site officiel', url: 'https://www.samsung.com/fr/' }],
        }),
      ],
      aliases,
    )
    const chatgpt = cell(report, 'chatgpt', '2026-11-02')
    expect(chatgpt.valid).toBe(2)
    expect(chatgpt.expected).toBe(2)
    expect(chatgpt.brands.Samsung.rates).toEqual({ presence: 1, mention: 0.5, citation: 0.5 })
    expect(chatgpt.brands.LG.rates).toEqual({ presence: 0.5, mention: 0.5, citation: 0 })
  })

  it('counts a brand once per response, however often it is named', () => {
    const report = analyze(
      config,
      [
        record({ question_id: 'q01', answer: 'Samsung, Samsung et encore Samsung.' }),
        record({ question_id: 'q02', answer: 'Rien.' }),
      ],
      aliases,
    )
    expect(cell(report, 'chatgpt', '2026-11-02').brands.Samsung.counts.mention).toBe(1)
  })

  it('assigns a response to its calendar week in Paris time', () => {
    // Sunday 15 Nov, 23:07 UTC is Monday 16 Nov, 00:07 in Paris.
    const report = analyze(config, [record({ collected_at: '2026-11-15T23:07:00Z' })], aliases)
    expect(report.weeks).toEqual([{ start: '2026-11-16', label: 'S47 · 16/11' }])
  })

  it('accepts dates with a UTC offset', () => {
    const report = analyze(config, [record({ collected_at: '2026-11-09T09:42:00+01:00' })], aliases)
    expect(report.weeks.map((w) => w.start)).toEqual(['2026-11-09'])
  })

  it('lists the brands with the tracked brand first', () => {
    expect(analyze(config, [record()], aliases).brands).toEqual(['Samsung', 'LG'])
  })
})

describe('analyze: data quality', () => {
  it('excludes failed collections and empty answers from the denominator and reports them', () => {
    const report = analyze(
      config,
      [
        record({ id: 'ok', question_id: 'q01' }),
        record({ id: 'timeout', question_id: 'q02', answer: null, error: 'timeout' }),
        record({ id: 'empty', assistant: 'gemini', question_id: 'q01', answer: '' }),
      ],
      aliases,
    )
    expect(cell(report, 'chatgpt', '2026-11-02').valid).toBe(1)
    expect(cell(report, 'chatgpt', '2026-11-02').brands.Samsung.rates.presence).toBe(1)
    expect(report.quality.failed).toEqual([
      {
        id: 'timeout',
        error: 'timeout',
        assistant: 'chatgpt',
        week: 'S45 · 02/11',
        questionId: 'q02',
      },
    ])
    expect(report.quality.empty).toEqual([
      { id: 'empty', assistant: 'gemini', week: 'S45 · 02/11', questionId: 'q01' },
    ])
  })

  it('counts a duplicate once and reports it', () => {
    const report = analyze(
      config,
      [record({ id: 'a', answer: 'Samsung.' }), record({ id: 'b', answer: 'Samsung.' })],
      aliases,
    )
    expect(cell(report, 'chatgpt', '2026-11-02').valid).toBe(1)
    expect(report.quality.duplicates).toEqual([{ keptId: 'a', ignoredIds: ['b'] }])
  })

  it('keeps the oldest record of a conflict and reports it', () => {
    const report = analyze(
      config,
      [
        record({ id: 'late', collected_at: '2026-11-02T10:00:00Z', answer: 'LG.' }),
        record({ id: 'early', collected_at: '2026-11-02T09:00:00Z', answer: 'Samsung.' }),
      ],
      aliases,
    )
    const chatgpt = cell(report, 'chatgpt', '2026-11-02')
    expect(chatgpt.valid).toBe(1)
    expect(chatgpt.brands.Samsung.counts.mention).toBe(1)
    expect(chatgpt.brands.LG.counts.mention).toBe(0)
    expect(report.quality.conflicts).toEqual([{ keptId: 'early', ignoredIds: ['late'] }])
  })

  it('reports missing responses and leaves the rate empty when no response is valid', () => {
    const report = analyze(config, [record({ assistant: 'chatgpt', question_id: 'q01' })], aliases)
    expect(report.quality.missing).toEqual([
      { assistant: 'chatgpt', week: 'S45 · 02/11', questionId: 'q02' },
      { assistant: 'gemini', week: 'S45 · 02/11', questionId: 'q01' },
      { assistant: 'gemini', week: 'S45 · 02/11', questionId: 'q02' },
    ])
    expect(cell(report, 'chatgpt', '2026-11-02').gaps).toEqual([
      { questionId: 'q02', cause: 'missing' },
    ])
    const gemini = cell(report, 'gemini', '2026-11-02')
    expect(gemini.valid).toBe(0)
    expect(gemini.brands.Samsung.rates.presence).toBeNull()
  })

  it('rejects records whose assistant or question is not in the configuration', () => {
    const report = analyze(
      config,
      [
        record({ id: 'ok' }),
        record({ id: 'x', assistant: 'claude' }),
        record({ id: 'y', question_id: 'q99' }),
      ],
      aliases,
    )
    expect(report.quality.rejected).toEqual([
      { id: 'x', reason: 'assistant inconnu : claude' },
      { id: 'y', reason: 'question inconnue : q99' },
    ])
    expect(report.assistants).toEqual(['chatgpt', 'gemini'])
  })

  it('throws an explicit error when the file is not a list of responses', () => {
    expect(() => analyze(config, { not: 'a list' }, aliases)).toThrow(/liste de réponses/)
    expect(() => analyze(config, [{ id: 'r-1' }], aliases)).toThrow(/r-1.*collected_at/)
  })
})

describe('analyze: combined rate across assistants', () => {
  it('divides total presences by total valid responses, not the mean of the rates', () => {
    const report = analyze(
      config,
      [
        // chatgpt: 2 valid, Samsung in both → 100 %
        record({ assistant: 'chatgpt', question_id: 'q01', answer: 'Samsung.' }),
        record({ assistant: 'chatgpt', question_id: 'q02', answer: 'Samsung.' }),
        // gemini: 1 valid, Samsung absent → 0 %
        record({ assistant: 'gemini', question_id: 'q01', answer: 'LG.' }),
      ],
      aliases,
    )
    const week = report.combined.find((w) => w.week.start === '2026-11-02')
    expect(week?.valid).toBe(3)
    expect(week?.expected).toBe(4)
    expect(week?.brands.Samsung.rates.presence).toBeCloseTo(2 / 3) // the mean of rates would be 0.5
  })
})

describe('analyze: questions without a valid response', () => {
  it('lists each question without a valid response with its cause', () => {
    const report = analyze(
      config,
      [
        record({ assistant: 'gemini', question_id: 'q01', answer: null, error: 'timeout' }),
        record({ assistant: 'chatgpt', question_id: 'q01', answer: '' }),
      ],
      aliases,
    )
    expect(cell(report, 'gemini', '2026-11-02').gaps).toEqual([
      { questionId: 'q01', cause: 'failed' },
      { questionId: 'q02', cause: 'missing' },
    ])
    expect(cell(report, 'chatgpt', '2026-11-02').gaps).toEqual([
      { questionId: 'q01', cause: 'empty' },
      { questionId: 'q02', cause: 'missing' },
    ])
  })

  it('keeps a valid retry over an older failed collection', () => {
    const report = analyze(
      config,
      [
        record({ id: 'retry', collected_at: '2026-11-02T10:00:00Z', answer: 'Samsung.' }),
        record({
          id: 'timeout',
          collected_at: '2026-11-02T09:00:00Z',
          answer: null,
          error: 'timeout',
        }),
      ],
      aliases,
    )
    expect(cell(report, 'chatgpt', '2026-11-02').brands.Samsung.counts.mention).toBe(1)
    expect(report.quality.conflicts).toEqual([{ keptId: 'retry', ignoredIds: ['timeout'] }])
    expect(report.quality.failed).toEqual([])
  })
})
