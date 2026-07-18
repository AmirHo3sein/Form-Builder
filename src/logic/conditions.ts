/**
 * Vueform-style condition evaluation.
 *
 * `conditions` is an array of condition entries, combined with AND:
 *   - `[field, value]`            — equality shorthand (value array → any-of)
 *   - `[field, op, value]`        — explicit operator
 *   - `[[...], [...], ...]`       — OR group: an array of condition tuples
 *                                    (detected: first item is itself an array)
 *
 * Malformed input is treated permissively (evaluates to true); a well-formed
 * condition referencing a missing/empty field fails.
 */
import { evaluateExpressionAsBoolean } from './expressions'

const OPERATORS = new Set([
  '==', '!=', '>', '>=', '<', '<=',
  'in', 'not_in', 'empty', 'not_empty',
  '^', '$', '*', 'between',
])

/** Read a field value from data, supporting dot paths as a fallback. */
function getFieldValue(data: Record<string, unknown>, field: string): unknown {
  if (field in data) return data[field]
  if (field.includes('.')) {
    let cursor: unknown = data
    for (const part of field.split('.')) {
      if (cursor === null || typeof cursor !== 'object') return undefined
      cursor = (cursor as Record<string, unknown>)[part]
    }
    return cursor
  }
  return undefined
}

/** Coerce to a finite number when sensible, else null. */
function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }
  return null
}

/** Loose equality: numbers-as-strings compare numerically, otherwise stringly. */
function looseEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a === null || a === undefined || b === null || b === undefined) {
    return (a === null || a === undefined) && (b === null || b === undefined)
  }
  if (typeof a === 'boolean' || typeof b === 'boolean') {
    return String(a) === String(b)
  }
  const na = toNumber(a)
  const nb = toNumber(b)
  if (na !== null && nb !== null) return na === nb
  return String(a) === String(b)
}

function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

/**
 * True when `actual` matches (any of) `expected`. Handles multi-value fields
 * (checkbox groups, multiselect) by checking for overlap rather than
 * comparing the whole array as a single value.
 */
function anyOf(actual: unknown, expected: unknown): boolean {
  const expectedList = Array.isArray(expected) ? expected : [expected]
  if (Array.isArray(actual)) {
    return actual.some((a) => expectedList.some((e) => looseEquals(a, e)))
  }
  return expectedList.some((e) => looseEquals(actual, e))
}

function compareNumeric(
  actual: unknown,
  expected: unknown,
  cmp: (a: number, b: number) => boolean,
): boolean {
  const a = toNumber(actual)
  const b = toNumber(expected)
  if (a === null || b === null) return false
  return cmp(a, b)
}

function evaluateTuple(tuple: unknown[], data: Record<string, unknown>): boolean {
  const field = tuple[0]
  if (typeof field !== 'string' || field === '') return true // malformed → permissive

  const actual = getFieldValue(data, field)

  if (tuple.length === 1) return !isEmptyValue(actual)

  // Unary operators may appear as 2-tuples: ['field', 'empty']
  const unary = tuple[1] === 'empty' || tuple[1] === 'not_empty'

  // [field, value] shorthand
  if (!unary && (tuple.length < 3 || !OPERATORS.has(String(tuple[1])))) {
    return anyOf(actual, tuple[1])
  }

  const op = String(tuple[1])
  const expected = tuple[2]

  switch (op) {
    case '==':
      return anyOf(actual, expected)
    case '!=':
      return !anyOf(actual, expected)
    case '>':
      return compareNumeric(actual, expected, (a, b) => a > b)
    case '>=':
      return compareNumeric(actual, expected, (a, b) => a >= b)
    case '<':
      return compareNumeric(actual, expected, (a, b) => a < b)
    case '<=':
      return compareNumeric(actual, expected, (a, b) => a <= b)
    case 'in':
      return anyOf(actual, expected)
    case 'not_in':
      return !anyOf(actual, expected)
    case 'empty':
      return isEmptyValue(actual)
    case 'not_empty':
      return !isEmptyValue(actual)
    case '^':
      return !isEmptyValue(actual) && String(actual).startsWith(String(expected))
    case '$':
      return !isEmptyValue(actual) && String(actual).endsWith(String(expected))
    case '*':
      if (Array.isArray(actual)) return actual.some((v) => looseEquals(v, expected))
      return !isEmptyValue(actual) && String(actual).includes(String(expected))
    case 'between': {
      if (!Array.isArray(expected) || expected.length < 2) return true
      return (
        compareNumeric(actual, expected[0], (a, b) => a >= b) &&
        compareNumeric(actual, expected[1], (a, b) => a <= b)
      )
    }
    default:
      return true
  }
}

function evaluateEntry(entry: unknown, data: Record<string, unknown>): boolean {
  if (!Array.isArray(entry) || entry.length === 0) return true // malformed → permissive
  // OR group: an array whose first item is itself an array of tuples
  if (Array.isArray(entry[0])) {
    const tuples = entry.filter((t): t is unknown[] => Array.isArray(t))
    if (tuples.length === 0) return true
    return tuples.some((t) => evaluateTuple(t, data))
  }
  return evaluateTuple(entry, data)
}

/**
 * Evaluate a Vueform-style `conditions` value against the current form data.
 * Returns true when the element should be visible.
 */
export function evaluateConditions(
  conditions: unknown,
  data: Record<string, unknown>,
): boolean {
  if (!Array.isArray(conditions) || conditions.length === 0) return true
  try {
    return conditions.every((entry) => evaluateEntry(entry, data))
  } catch {
    return true
  }
}

/**
 * Like `evaluateConditions`, but also accepts an expression string (the
 * "Expression" tab alternative to the visual conditions builder). Used
 * wherever a conditions slot may hold either representation.
 */
export function evaluateConditionValue(value: unknown, data: Record<string, unknown>): boolean {
  if (typeof value === 'string') {
    if (!value.trim()) return true
    return evaluateExpressionAsBoolean(value, data)
  }
  return evaluateConditions(value, data)
}

/** List all field names referenced by a conditions value. */
export function conditionTargets(conditions: unknown): string[] {
  const targets: string[] = []
  if (!Array.isArray(conditions)) return targets

  const visitTuple = (tuple: unknown[]) => {
    if (typeof tuple[0] === 'string' && tuple[0] !== '') targets.push(tuple[0])
  }

  for (const entry of conditions) {
    if (!Array.isArray(entry) || entry.length === 0) continue
    if (Array.isArray(entry[0])) {
      for (const tuple of entry) {
        if (Array.isArray(tuple)) visitTuple(tuple)
      }
    } else {
      visitTuple(entry)
    }
  }
  return [...new Set(targets)]
}

/** Return a copy of `conditions` with every reference to `oldName` replaced by `newName`. */
export function renameConditionField(conditions: unknown, oldName: string, newName: string): unknown {
  if (!Array.isArray(conditions)) return conditions

  const renameTuple = (tuple: unknown[]): unknown[] =>
    tuple[0] === oldName ? [newName, ...tuple.slice(1)] : tuple

  return conditions.map((entry) => {
    if (!Array.isArray(entry)) return entry
    if (Array.isArray(entry[0])) {
      return entry.map((t) => (Array.isArray(t) ? renameTuple(t) : t))
    }
    return renameTuple(entry)
  })
}
