import { detect } from './detect'
import type { Brand, RawResponse } from './types'
import { type CalendarWeek, calendarWeek } from './week'

export type Config = {
  brand: { name: string }
  competitors: { name: string }[]
  assistants: string[]
  questions: { id: string }[]
}

/** Aliases per brand name. */
export type Aliases = Record<string, string[]>

export type Metric = 'presence' | 'mention' | 'citation'
export const METRICS: Metric[] = ['presence', 'mention', 'citation']

export type BrandStats = {
  counts: Record<Metric, number>
  /** null when there is no valid response to divide by */
  rates: Record<Metric, number | null>
}

export type Cell = {
  assistant: string
  week: CalendarWeek
  /** number of valid responses */
  valid: number
  /** number of questions tracked */
  expected: number
  /** questions without a valid response in this cell, with the cause */
  gaps: Gap[]
  brands: Record<string, BrandStats>
}

/** Why a question has no valid response: absent from the file, failed collection, empty answer. */
export type GapCause = 'missing' | 'failed' | 'empty'
export type Gap = { questionId: string; cause: GapCause }

export type CombinedWeek = {
  week: CalendarWeek
  valid: number
  expected: number
  brands: Record<string, BrandStats>
}

/** Where a record belongs: assistant, calendar week label, question. */
export type Located = { assistant: string; week: string; questionId: string }

export type QualityReport = {
  /** number of records read from the file */
  records: number
  duplicates: { keptId: string; ignoredIds: string[] }[]
  conflicts: { keptId: string; ignoredIds: string[] }[]
  failed: (Located & { id: string; error: string })[]
  empty: (Located & { id: string })[]
  missing: { assistant: string; week: string; questionId: string }[]
  rejected: { id: string; reason: string }[]
}

export type Report = {
  /** tracked brand first, then competitors in config order */
  brands: string[]
  assistants: string[]
  weeks: CalendarWeek[]
  cells: Cell[]
  combined: CombinedWeek[]
  quality: QualityReport
}

export class InvalidImportError extends Error {}

type Dated = RawResponse & { time: number; week: CalendarWeek }

export function analyze(config: Config, raw: unknown, aliases: Aliases): Report {
  const records = validate(raw)
  const brands: Brand[] = [config.brand, ...config.competitors].map(({ name }) => ({
    name,
    aliases: aliases[name] ?? [],
  }))
  const quality: QualityReport = {
    records: records.length,
    duplicates: [],
    conflicts: [],
    failed: [],
    empty: [],
    missing: [],
    rejected: [],
  }

  // 1. Keep only records that belong to the configuration and have a readable date.
  const assistants = new Set(config.assistants)
  const questions = new Set(config.questions.map((q) => q.id))
  const accepted: Dated[] = []
  for (const r of records) {
    const time = Date.parse(r.collected_at)
    if (!assistants.has(r.assistant)) {
      quality.rejected.push({ id: r.id, reason: `assistant inconnu : ${r.assistant}` })
    } else if (!questions.has(r.question_id)) {
      quality.rejected.push({ id: r.id, reason: `question inconnue : ${r.question_id}` })
    } else if (Number.isNaN(time)) {
      quality.rejected.push({ id: r.id, reason: `date illisible : ${r.collected_at}` })
    } else {
      accepted.push({ ...r, time, week: calendarWeek(new Date(time)) })
    }
  }

  // 2. One response per assistant × question × calendar week: a valid record wins, then the oldest.
  const groups = new Map<string, Dated[]>()
  for (const r of accepted) {
    const key = [r.assistant, r.question_id, r.week.start].join('|')
    groups.set(key, [...(groups.get(key) ?? []), r])
  }
  const responses = new Map<string, Dated>()
  for (const [key, group] of groups) {
    const [kept, ...others] = group.sort(
      (a, b) =>
        Number(isValid(b)) - Number(isValid(a)) || a.time - b.time || a.id.localeCompare(b.id),
    )
    responses.set(key, kept)
    const duplicates = others.filter((o) => sameContent(o, kept)).map((o) => o.id)
    const conflicts = others.filter((o) => !sameContent(o, kept)).map((o) => o.id)
    if (duplicates.length) quality.duplicates.push({ keptId: kept.id, ignoredIds: duplicates })
    if (conflicts.length) quality.conflicts.push({ keptId: kept.id, ignoredIds: conflicts })
  }

  // 3. Valid responses only: failed collections and empty answers are reported, not counted.
  const valid = new Map<string, Dated>()
  for (const [key, r] of responses) {
    if (isValid(r)) valid.set(key, r)
    else {
      const where = { assistant: r.assistant, week: r.week.label, questionId: r.question_id }
      if (r.error) quality.failed.push({ id: r.id, error: r.error, ...where })
      else quality.empty.push({ id: r.id, ...where })
    }
  }

  // 4. Counts per assistant × week, then rates.
  const weeks = [...new Map(accepted.map((r) => [r.week.start, r.week])).values()].sort((a, b) =>
    a.start.localeCompare(b.start),
  )
  const cells: Cell[] = []
  for (const assistant of config.assistants) {
    for (const week of weeks) {
      const counts = Object.fromEntries(brands.map((b) => [b.name, zero()]))
      const gaps: Gap[] = []
      let validCount = 0
      for (const { id: questionId } of config.questions) {
        const key = [assistant, questionId, week.start].join('|')
        const recorded = responses.get(key)
        if (!recorded) quality.missing.push({ assistant, week: week.label, questionId })
        const response = valid.get(key)
        if (!response) {
          gaps.push({
            questionId,
            cause: !recorded ? 'missing' : recorded.error ? 'failed' : 'empty',
          })
          continue
        }
        validCount++
        const detection = detect(response, brands)
        for (const b of brands) {
          const { mention, citation } = detection[b.name]
          if (mention) counts[b.name].mention++
          if (citation) counts[b.name].citation++
          if (mention || citation) counts[b.name].presence++
        }
      }
      cells.push({
        assistant,
        week,
        valid: validCount,
        expected: config.questions.length,
        gaps,
        brands: toStats(counts, validCount),
      })
    }
  }

  // 5. Combined rate per week: total counts over total valid responses.
  const combined: CombinedWeek[] = weeks.map((week) => {
    const inWeek = cells.filter((c) => c.week.start === week.start)
    const validCount = sum(inWeek.map((c) => c.valid))
    const counts = Object.fromEntries(
      brands.map((b) => [
        b.name,
        {
          presence: sum(inWeek.map((c) => c.brands[b.name].counts.presence)),
          mention: sum(inWeek.map((c) => c.brands[b.name].counts.mention)),
          citation: sum(inWeek.map((c) => c.brands[b.name].counts.citation)),
        },
      ]),
    )
    return {
      week,
      valid: validCount,
      expected: sum(inWeek.map((c) => c.expected)),
      brands: toStats(counts, validCount),
    }
  })

  return {
    brands: brands.map((b) => b.name),
    assistants: config.assistants,
    weeks,
    cells,
    combined,
    quality,
  }
}

const zero = (): Record<Metric, number> => ({ presence: 0, mention: 0, citation: 0 })
const sum = (values: number[]) => values.reduce((total, v) => total + v, 0)

function toStats(counts: Record<string, Record<Metric, number>>, valid: number) {
  const rate = (n: number) => (valid === 0 ? null : n / valid)
  return Object.fromEntries(
    Object.entries(counts).map(([brand, c]): [string, BrandStats] => [
      brand,
      {
        counts: c,
        rates: { presence: rate(c.presence), mention: rate(c.mention), citation: rate(c.citation) },
      },
    ]),
  )
}

/** A valid response carries an actual answer text and no collection error. */
const isValid = (r: RawResponse) => !r.error && Boolean(r.answer?.trim())

function sameContent(a: RawResponse, b: RawResponse) {
  return (
    a.answer === b.answer &&
    a.error === b.error &&
    JSON.stringify(a.sources) === JSON.stringify(b.sources)
  )
}

const isString = (v: unknown): v is string => typeof v === 'string'

/** Checks the shape of the imported file; throws a French message naming the faulty record. */
function validate(raw: unknown): RawResponse[] {
  if (!Array.isArray(raw)) {
    throw new InvalidImportError('Le fichier doit contenir une liste de réponses (tableau JSON).')
  }
  return raw.map((item, index) => {
    const r = (item ?? {}) as Record<string, unknown>
    const fail = (field: string) => {
      const label = isString(r.id) ? r.id : `n° ${index + 1}`
      throw new InvalidImportError(`Réponse ${label} : champ « ${field} » manquant ou invalide.`)
    }
    for (const field of ['id', 'collected_at', 'assistant', 'question_id']) {
      if (!isString(r[field])) fail(field)
    }
    if (r.answer !== null && !isString(r.answer)) fail('answer')
    if (r.error !== undefined && !isString(r.error)) fail('error')
    const sources = r.sources ?? []
    if (!Array.isArray(sources) || !sources.every((s) => isString(s?.url))) fail('sources')
    return { ...r, sources } as RawResponse
  })
}
