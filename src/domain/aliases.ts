import type { Aliases } from './analyze'

const isAliasList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((a) => typeof a === 'string')

/**
 * Reads aliases saved in the browser. Any invalid value falls back to the defaults:
 * the stored value is a display preference, never trusted as is.
 */
export function loadAliases(stored: string | null, defaults: Aliases): Aliases {
  if (stored === null) return defaults
  let parsed: unknown
  try {
    parsed = JSON.parse(stored)
  } catch {
    return defaults
  }
  if (typeof parsed !== 'object' || parsed === null) return defaults
  const values = parsed as Record<string, unknown>
  if (Object.values(values).some((v) => !isAliasList(v))) return defaults
  return Object.fromEntries(
    Object.entries(defaults).map(([brand, fallback]) => {
      const value = values[brand]
      return [brand, isAliasList(value) ? value : fallback]
    }),
  )
}

/** Adds an alias typed by the user: trimmed, ignored when empty or already present (any case). */
export function addAlias(aliases: string[], value: string): string[] {
  const alias = value.trim()
  if (!alias || aliases.some((a) => a.toLowerCase() === alias.toLowerCase())) return aliases
  return [...aliases, alias]
}
