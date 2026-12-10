const parisDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** A calendar week: Monday to Sunday, Paris time. */
export type CalendarWeek = {
  /** Monday of the week, YYYY-MM-DD */
  start: string
  /** e.g. "S47 · 16/11" (ISO week number and Monday) */
  label: string
}

const DAY_MS = 86_400_000

export function calendarWeek(instant: Date): CalendarWeek {
  const [year, month, day] = parisDate.format(instant).split('-').map(Number)
  const monday = new Date(Date.UTC(year, month - 1, day))
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
  const start = monday.toISOString().slice(0, 10)

  // ISO 8601: the week belongs to the year of its Thursday.
  const thursday = new Date(monday.getTime() + 3 * DAY_MS)
  const firstOfYear = Date.UTC(thursday.getUTCFullYear(), 0, 1)
  const isoWeek = Math.floor((thursday.getTime() - firstOfYear) / DAY_MS / 7) + 1

  return { start, label: `S${isoWeek} · ${start.slice(8, 10)}/${start.slice(5, 7)}` }
}
