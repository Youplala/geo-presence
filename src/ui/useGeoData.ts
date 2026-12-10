import { useMemo, useState } from 'react'
import defaultAliases from '../../data/aliases.json'
import config from '../../data/config.json'
import { loadAliases } from '../domain/aliases'
import { type Aliases, analyze, InvalidImportError, type Report } from '../domain/analyze'

const ALIASES_KEY = 'geo-presence:aliases'

type Loaded = { raw: unknown; source: string }

/** Everything a view needs: the configuration, the imported data, the report and the aliases. */
export function useGeoData() {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [aliases, setAliasesState] = useState<Aliases>(() =>
    loadAliases(localStorage.getItem(ALIASES_KEY), defaultAliases),
  )

  const analysis = useMemo((): { report: Report | null; error: string | null } => {
    if (!loaded) return { report: null, error: null }
    try {
      return { report: analyze(config, loaded.raw, aliases), error: null }
    } catch (error) {
      if (error instanceof InvalidImportError) return { report: null, error: error.message }
      throw error
    }
  }, [loaded, aliases])

  const importFile = async (file: File) => {
    try {
      setLoaded({ raw: JSON.parse(await file.text()), source: file.name })
      setReadError(null)
    } catch {
      setLoaded(null)
      setReadError(`« ${file.name} » n'est pas un fichier JSON valide.`)
    }
  }

  const loadSample = async () => {
    const sample = await import('../../data/responses.json')
    setLoaded({ raw: sample.default, source: 'Données d’exemple (novembre 2026)' })
    setReadError(null)
  }

  const setAliases = (next: Aliases) => {
    setAliasesState(next)
    localStorage.setItem(ALIASES_KEY, JSON.stringify(next))
  }

  const resetAliases = () => {
    localStorage.removeItem(ALIASES_KEY)
    setAliasesState(defaultAliases)
  }

  return {
    config,
    source: loaded?.source ?? null,
    report: analysis.report,
    error: readError ?? analysis.error,
    importFile,
    loadSample,
    aliases,
    setAliases,
    resetAliases,
  }
}

export type GeoData = ReturnType<typeof useGeoData>
