/**
 * Normalizes the many shapes `schema.items` can take into a flat option list.
 *
 * Supported inputs:
 *  - `string[]`                          → value === label
 *  - `{ value, label, description? }[]`  → passed through
 *  - `Record<value, label>`              → entries
 */
export interface NormalizedItem {
  value: string
  label: string
  description?: string
}

export function normalizeItems(items: unknown): NormalizedItem[] {
  if (Array.isArray(items)) {
    return items.map((item) => {
      if (item !== null && typeof item === 'object') {
        const o = item as Record<string, unknown>
        const value = String(o.value ?? o.label ?? '')
        const label = String(o.label ?? value)
        const description = o.description != null && o.description !== '' ? String(o.description) : undefined
        return { value, label, description }
      }
      return { value: String(item), label: String(item) }
    })
  }
  if (items !== null && typeof items === 'object') {
    return Object.entries(items as Record<string, unknown>).map(([value, label]) => ({
      value,
      label: String(label ?? value),
    }))
  }
  return []
}

/** Loose equality used when matching live values against normalized item values. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a == null || b == null) return false
  return String(a) === String(b)
}

/** Normalizes a (possibly undefined) live/default value into an array of strings. */
export function toValueArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v))
  if (value == null || value === '') return []
  return [String(value)]
}
