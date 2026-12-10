import type { Metric, Report } from '../domain/analyze'
import { toPercent } from './theme'

export type TrackedSummary = {
  brand: string
  weekLabel: string
  previousWeekLabel: string | null
  ratePercent: number | null
  /** change versus the previous week, in percentage points (rounded rates) */
  deltaPoints: number | null
  /** 1 = highest rate among all brands this week */
  rank: number | null
  /** another brand has exactly the same rate */
  tied: boolean
  brandCount: number
  mentionPercent: number | null
  citationPercent: number | null
  best: { assistant: string; ratePercent: number } | null
  worst: { assistant: string; ratePercent: number } | null
  /** every brand, highest rate first */
  ranking: { brand: string; ratePercent: number | null }[]
  /** every assistant with a rate, highest first */
  byAssistant: { assistant: string; ratePercent: number }[]
  /** combined rate of the tracked brand, week by week */
  trend: (number | null)[]
}

/** Headline figures of the tracked brand for the latest calendar week (combined rate). */
export function trackedSummary(report: Report, metric: Metric): TrackedSummary | null {
  const latest = report.combined.at(-1)
  if (!latest) return null
  const previous = report.combined.at(-2)
  const brand = report.brands[0]
  const ratePercent = toPercent(latest.brands[brand].rates[metric])
  const previousPercent = previous ? toPercent(previous.brands[brand].rates[metric]) : null

  const others = report.brands.map((b) => toPercent(latest.brands[b].rates[metric]) ?? -1)
  const byAssistant = report.cells
    .filter((c) => c.week.start === latest.week.start)
    .map((c) => ({ assistant: c.assistant, ratePercent: toPercent(c.brands[brand].rates[metric]) }))
    .filter((a): a is { assistant: string; ratePercent: number } => a.ratePercent !== null)
    .sort((a, b) => b.ratePercent - a.ratePercent)

  return {
    brand,
    weekLabel: latest.week.label,
    previousWeekLabel: previous?.week.label ?? null,
    ratePercent,
    deltaPoints:
      ratePercent !== null && previousPercent !== null ? ratePercent - previousPercent : null,
    rank: ratePercent === null ? null : 1 + others.filter((r) => r > ratePercent).length,
    tied: ratePercent !== null && others.filter((r) => r === ratePercent).length > 1,
    brandCount: report.brands.length,
    mentionPercent: toPercent(latest.brands[brand].rates.mention),
    citationPercent: toPercent(latest.brands[brand].rates.citation),
    ranking: report.brands
      .map((b) => ({ brand: b, ratePercent: toPercent(latest.brands[b].rates[metric]) }))
      .sort((a, b) => (b.ratePercent ?? -1) - (a.ratePercent ?? -1)),
    byAssistant,
    trend: report.combined.map((w) => toPercent(w.brands[brand].rates[metric])),
    best: byAssistant[0] ?? null,
    worst: byAssistant.length > 1 ? (byAssistant.at(-1) ?? null) : null,
  }
}
