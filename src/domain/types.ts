export type Source = { title: string; url: string }

/** One record of the responses file, as collected. */
export type RawResponse = {
  id: string
  collected_at: string
  assistant: string
  question_id: string
  answer: string | null
  sources: Source[]
  error?: string
}

export type Brand = { name: string; aliases: string[] }

export type BrandDetection = { mention: boolean; citation: boolean }

/** Detection result per brand name. */
export type Detection = Record<string, BrandDetection>
