import type { Brand, Detection, Source } from './types'

type Answer = { answer: string | null; sources: Source[] }

const escapeRegExp = (term: string) => term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')

/** Matches a term as a whole word, ignoring case: no letter or digit right before or after it. */
const wholeWord = (term: string) =>
  new RegExp('(?<![\\p{L}\\p{N}])' + escapeRegExp(term) + '(?![\\p{L}\\p{N}])', 'iu')

/** True when one label of the URL's host name equals the brand name ("www.samsung.com" → Samsung). */
const isBrandSite = (url: string, brand: Brand) => {
  try {
    return new URL(url).hostname.toLowerCase().split('.').includes(brand.name.toLowerCase())
  } catch {
    return false
  }
}

export function detect(response: Answer, brands: Brand[]): Detection {
  const text = response.answer ?? ''
  const result: Detection = {}
  for (const brand of brands) {
    result[brand.name] = {
      mention: [brand.name, ...brand.aliases].some((term) => wholeWord(term).test(text)),
      citation: response.sources.some((source) => isBrandSite(source.url, brand)),
    }
  }
  return result
}
