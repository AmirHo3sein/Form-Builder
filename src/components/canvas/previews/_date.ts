/**
 * Tiny shared helpers for the date-family previews
 * (date, datetime, time, dates, dateRange).
 */

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/** '2026-07-17' → 'Jul 17, 2026'. Falls back to the raw string. */
export function formatDateDisplay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return iso
  const month = MONTHS[Number(m[2]) - 1]
  if (!month) return iso
  return `${month} ${Number(m[3])}, ${m[1]}`
}

/** Editor-mode placeholder hint derived from the element schema. */
export function dateHint(
  schema: Record<string, unknown>,
  kind: 'date' | 'datetime' | 'time',
): string {
  const p = schema.placeholder
  if (typeof p === 'string' && p) return p
  const f = schema.displayFormat
  if (typeof f === 'string' && f) return f
  if (kind === 'datetime') return 'YYYY-MM-DD HH:mm'
  if (kind === 'time') return schema.seconds === true ? 'HH:mm:ss' : 'HH:mm'
  return 'YYYY-MM-DD'
}

/** Read a string key off a schema, '' when absent/non-string. */
export function schemaStr(schema: Record<string, unknown>, key: string): string {
  const v = schema[key]
  return typeof v === 'string' ? v : ''
}

/** Read an addon ('before' | 'after') off schema.addons. */
export function schemaAddon(
  schema: Record<string, unknown>,
  key: 'before' | 'after',
): string {
  const a = schema.addons
  if (a && typeof a === 'object') {
    const v = (a as Record<string, unknown>)[key]
    if (typeof v === 'string') return v
  }
  return ''
}
