import { describe, expect, it } from 'vitest'
import { analyze, type Config } from './analyze'
import { weeksWithDifferentQuestions } from './coverage'

const config: Config = {
  brand: { name: 'Samsung' },
  competitors: [],
  assistants: ['chatgpt', 'gemini'],
  questions: [{ id: 'q01' }, { id: 'q02' }],
}
const at = '2026-11-02T09:00:00Z'
const ok = (assistant: string, question_id: string) => ({
  id: `${assistant}-${question_id}`,
  collected_at: at,
  assistant,
  question_id,
  answer: 'Samsung.',
  sources: [],
})

describe('weeksWithDifferentQuestions', () => {
  it('flags a week where assistants miss different questions, even with the same count', () => {
    const report = analyze(config, [ok('chatgpt', 'q01'), ok('gemini', 'q02')], { Samsung: [] })
    expect(weeksWithDifferentQuestions(report)).toEqual([
      { week: report.weeks[0], cells: report.cells },
    ])
  })

  it('does not flag a week where every assistant has the same questions', () => {
    const report = analyze(config, [ok('chatgpt', 'q01'), ok('gemini', 'q01')], { Samsung: [] })
    expect(weeksWithDifferentQuestions(report)).toEqual([])
  })
})
