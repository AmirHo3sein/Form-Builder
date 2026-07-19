/**
 * Vueform/Laravel-style validation.
 *
 * `validateValue(value, rules, ctx)` returns an array of human-readable error
 * messages. Rules come as a pipe string (`'required|min:2,4'`), an array of
 * rule strings, or undefined.
 */
import { evaluateConditionValue } from './conditions'

export interface ValidationContext {
  /** Full form data (for field-reference rules: same/different/gt/confirmed…) */
  data: Record<string, unknown>
  /** Display name used in messages (falls back to humanized `name`) */
  fieldName?: string
  /** The field key in `data` (used by `confirmed`) */
  name?: string
  /**
   * Per-rule conditions (conditions array or expression string), keyed by
   * rule name — e.g. `{ required: [['country', '==', 'US']] }` makes
   * `required` apply only when that condition holds. A rule with no entry
   * here applies unconditionally.
   */
  ruleConditions?: Record<string, unknown>
}

interface ParsedRule {
  name: string
  params: string
}

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

/** Portion of a rule string after the first ':' ('' when absent). */
export function ruleParams(rule: string): string {
  const idx = rule.indexOf(':')
  return idx === -1 ? '' : rule.slice(idx + 1)
}

/** Rule name before the first ':'. */
export function ruleName(rule: string): string {
  const idx = rule.indexOf(':')
  return (idx === -1 ? rule : rule.slice(0, idx)).trim()
}

export function parseRules(rules: string | string[] | undefined | null): ParsedRule[] {
  if (rules === undefined || rules === null) return []
  const list = Array.isArray(rules) ? rules : [String(rules)]
  const parsed: ParsedRule[] = []
  for (const raw of list) {
    if (typeof raw !== 'string') continue
    // Array items are taken verbatim (protects regex rules containing '|');
    // a plain string is split on '|'.
    const segments = Array.isArray(rules) ? [raw] : raw.split('|')
    for (const part of segments) {
      const trimmed = part.trim()
      if (!trimmed) continue
      parsed.push({ name: ruleName(trimmed), params: ruleParams(trimmed) })
    }
  }
  return parsed
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }
  return null
}

function looseEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a === null || a === undefined || b === null || b === undefined) {
    return (a === null || a === undefined) && (b === null || b === undefined)
  }
  if (typeof a === 'boolean' || typeof b === 'boolean') return String(a) === String(b)
  const na = toNumber(a)
  const nb = toNumber(b)
  if (na !== null && nb !== null) return na === nb
  return String(a) === String(b)
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

function humanize(name: string): string {
  return capitalize(name.replace(/[_-]+/g, ' ').trim())
}

type ValueKind = 'string' | 'number' | 'array'

function kindOf(value: unknown, rules: ParsedRule[]): ValueKind {
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number') return 'number'
  if (
    typeof value === 'string' &&
    rules.some((r) => r.name === 'numeric' || r.name === 'integer') &&
    toNumber(value) !== null
  ) {
    return 'number'
  }
  return 'string'
}

/** The "measure" of a value for min/max/between/size. */
function measure(value: unknown, kind: ValueKind): number | null {
  if (kind === 'array') return Array.isArray(value) ? value.length : null
  if (kind === 'number') return toNumber(value)
  return typeof value === 'string' ? value.length : String(value ?? '').length
}

function unit(n: number, kind: ValueKind): string {
  if (kind === 'string') return `${n} character${n === 1 ? '' : 's'}`
  if (kind === 'array') return `${n} item${n === 1 ? '' : 's'}`
  return String(n)
}

function isAccepted(value: unknown): boolean {
  return (
    value === true ||
    value === 1 ||
    value === '1' ||
    value === 'true' ||
    value === 'yes' ||
    value === 'on'
  )
}

/* ---------------- dates ---------------- */

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function parseDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value !== 'string' && typeof value !== 'number') return null
  if (typeof value === 'string' && value.trim() === '') return null
  if (typeof value === 'string') {
    // Date-only strings (YYYY-MM-DD) must parse as LOCAL midnight — `new
    // Date('YYYY-MM-DD')` parses as UTC midnight, which skews 'today' /
    // 'yesterday' / 'tomorrow' comparisons by the timezone offset.
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
    if (dateOnly) {
      const d = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
      return Number.isNaN(d.getTime()) ? null : d
    }
  }
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Resolve a date rule param: today/yesterday/tomorrow, field ref, or ISO date. */
function resolveDateParam(param: string, data: Record<string, unknown>): Date | null {
  const key = param.trim().toLowerCase()
  const today = startOfDay(new Date())
  if (key === 'today') return today
  if (key === 'yesterday') return new Date(today.getTime() - 86400000)
  if (key === 'tomorrow') return new Date(today.getTime() + 86400000)
  if (param in data) return parseDate(data[param])
  return parseDate(param)
}

function dateParamLabel(param: string): string {
  const key = param.trim().toLowerCase()
  if (key === 'today' || key === 'yesterday' || key === 'tomorrow') return key
  return param
}

/** Very lightweight date_format check: token pattern match. */
function matchesDateFormat(value: string, format: string): boolean {
  const tokenMap: Record<string, string> = {
    YYYY: '\\d{4}',
    YY: '\\d{2}',
    MM: '\\d{2}',
    M: '\\d{1,2}',
    DD: '\\d{2}',
    D: '\\d{1,2}',
    HH: '\\d{2}',
    H: '\\d{1,2}',
    mm: '\\d{2}',
    m: '\\d{1,2}',
    ss: '\\d{2}',
    s: '\\d{1,2}',
  }
  let pattern = ''
  let i = 0
  const tokens = Object.keys(tokenMap).sort((a, b) => b.length - a.length)
  while (i < format.length) {
    const token = tokens.find((t) => format.startsWith(t, i))
    if (token) {
      pattern += tokenMap[token]
      i += token.length
    } else {
      pattern += format[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      i++
    }
  }
  return new RegExp(`^${pattern}$`).test(value)
}

/* ---------------- misc regexes ---------------- */

const EMAIL_RE = /^[^\s@]+(\.[^\s@.]+)*@[^\s@]+\.[^\s@]{2,}$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isValidUrl(value: string): boolean {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'ftp:'
  } catch {
    return false
  }
}

function stripRegexSlashes(param: string): { source: string; flags: string } {
  const m = /^\/(.*)\/([a-z]*)$/s.exec(param)
  if (m) return { source: m[1], flags: m[2] }
  return { source: param, flags: '' }
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

export function validateValue(
  value: unknown,
  rules: string | string[] | undefined | null,
  ctx: ValidationContext,
): string[] {
  const parsed = parseRules(rules)
  if (parsed.length === 0) return []

  const data = ctx.data ?? {}
  const field =
    (ctx.fieldName && ctx.fieldName.trim()) ||
    (ctx.name ? humanize(ctx.name) : '') ||
    'Value'

  const errors: string[] = []
  const empty = isEmptyValue(value)
  const has = (name: string) => parsed.some((r) => r.name === name)
  /** A rule with no entry in ruleConditions applies unconditionally. */
  const ruleApplies = (name: string) => {
    const cond = ctx.ruleConditions?.[name]
    return cond == null ? true : evaluateConditionValue(cond, data)
  }

  if (empty) {
    // 'nullable' only means "other rules don't apply to an empty value" —
    // which this branch already guarantees by construction. It must NOT
    // suppress 'required'/'accepted': fields like Number/Email/URL ship
    // with 'nullable' baked into their base rules, and toggling "Required"
    // on prepends 'required' without stripping it, so an early return here
    // would silently let required empty fields submit.
    if (has('required') && ruleApplies('required')) {
      errors.push(`The ${field} field is required.`)
    }
    if (has('accepted') && ruleApplies('accepted') && !isAccepted(value)) {
      errors.push(`The ${field} must be accepted.`)
    }
    return errors
  }

  const kind = kindOf(value, parsed)
  const num = toNumber(value)
  const str = typeof value === 'string' ? value : String(value)

  /** field-reference helper: prefer the referenced field, fall back to literal */
  const refValue = (param: string): unknown =>
    param in data ? data[param] : param
  const refLabel = (param: string): string =>
    param in data ? `${humanize(param)} field` : param

  for (const rule of parsed) {
    const p = rule.params
    const parts = p === '' ? [] : p.split(',').map((s) => s.trim())

    switch (rule.name) {
      case 'required':
      case 'nullable':
        break

      case 'accepted':
        if (!isAccepted(value)) errors.push(`The ${field} must be accepted.`)
        break

      case 'email':
        if (typeof value !== 'string' || !EMAIL_RE.test(value)) {
          errors.push(`The ${field} field must be a valid email address.`)
        }
        break

      case 'url':
        if (typeof value !== 'string' || !isValidUrl(value)) {
          errors.push(`The ${field} field must be a valid URL.`)
        }
        break

      case 'uuid':
        if (typeof value !== 'string' || !UUID_RE.test(value)) {
          errors.push(`The ${field} field must be a valid UUID.`)
        }
        break

      case 'integer':
        if (
          !(typeof value === 'number' && Number.isInteger(value)) &&
          !(typeof value === 'string' && /^-?\d+$/.test(value.trim()))
        ) {
          errors.push(`The ${field} field must be an integer.`)
        }
        break

      case 'numeric':
        if (num === null) errors.push(`The ${field} field must be a number.`)
        break

      case 'boolean':
        if (
          typeof value !== 'boolean' &&
          !['0', '1', 'true', 'false', 0, 1].some((v) => v === value)
        ) {
          errors.push(`The ${field} field must be true or false.`)
        }
        break

      case 'string':
        if (typeof value !== 'string') {
          errors.push(`The ${field} field must be a string.`)
        }
        break

      case 'array':
        if (!Array.isArray(value)) {
          errors.push(`The ${field} field must be an array.`)
        }
        break

      case 'alpha':
        if (!/^[a-zA-Z]+$/.test(str)) {
          errors.push(`The ${field} field may only contain letters.`)
        }
        break

      case 'alpha_num':
        if (!/^[a-zA-Z0-9]+$/.test(str)) {
          errors.push(`The ${field} field may only contain letters and numbers.`)
        }
        break

      case 'alpha_dash':
        if (!/^[a-zA-Z0-9_-]+$/.test(str)) {
          errors.push(
            `The ${field} field may only contain letters, numbers, dashes and underscores.`,
          )
        }
        break

      case 'min': {
        const limit = toNumber(parts[0])
        const m = measure(value, kind)
        if (limit !== null && (m === null || m < limit)) {
          errors.push(
            kind === 'number'
              ? `The ${field} field must be at least ${limit}.`
              : `The ${field} field must be at least ${unit(limit, kind)}.`,
          )
        }
        break
      }

      case 'max': {
        const limit = toNumber(parts[0])
        const m = measure(value, kind)
        if (limit !== null && (m === null || m > limit)) {
          errors.push(
            kind === 'number'
              ? `The ${field} field may not be greater than ${limit}.`
              : `The ${field} field may not be greater than ${unit(limit, kind)}.`,
          )
        }
        break
      }

      case 'between': {
        const lo = toNumber(parts[0])
        const hi = toNumber(parts[1])
        const m = measure(value, kind)
        if (lo !== null && hi !== null && (m === null || m < lo || m > hi)) {
          errors.push(`The ${field} field must be between ${lo} and ${hi}.`)
        }
        break
      }

      case 'size': {
        const target = toNumber(parts[0])
        const m = measure(value, kind)
        if (target !== null && m !== target) {
          errors.push(
            kind === 'number'
              ? `The ${field} field must be ${target}.`
              : `The ${field} field must be ${unit(target, kind)}.`,
          )
        }
        break
      }

      case 'digits': {
        const n = toNumber(parts[0])
        if (n === null || !/^\d+$/.test(str) || str.length !== n) {
          errors.push(`The ${field} field must be ${n ?? parts[0]} digits.`)
        }
        break
      }

      case 'digits_between': {
        const lo = toNumber(parts[0])
        const hi = toNumber(parts[1])
        if (
          lo === null ||
          hi === null ||
          !/^\d+$/.test(str) ||
          str.length < lo ||
          str.length > hi
        ) {
          errors.push(`The ${field} field must be between ${parts[0]} and ${parts[1]} digits.`)
        }
        break
      }

      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        const refRaw = refValue(parts[0] ?? '')
        // Same-type "size" comparison, mirroring Laravel: numbers compare by
        // value, strings/arrays compare by length/count.
        const other = toNumber(refRaw) ?? measure(refRaw, kindOf(refRaw, []))
        const mine = num ?? measure(value, kind)
        const ok =
          other !== null &&
          mine !== null &&
          (rule.name === 'gt'
            ? mine > other
            : rule.name === 'gte'
              ? mine >= other
              : rule.name === 'lt'
                ? mine < other
                : mine <= other)
        if (!ok) {
          const words: Record<string, string> = {
            gt: 'greater than',
            gte: 'greater than or equal to',
            lt: 'less than',
            lte: 'less than or equal to',
          }
          errors.push(`The ${field} field must be ${words[rule.name]} the ${refLabel(parts[0] ?? '')}.`)
        }
        break
      }

      case 'in':
        if (!parts.some((opt) => looseEquals(value, opt))) {
          errors.push(`The selected ${field} is invalid.`)
        }
        break

      case 'not_in':
        if (parts.some((opt) => looseEquals(value, opt))) {
          errors.push(`The selected ${field} is invalid.`)
        }
        break

      case 'regex': {
        try {
          const { source, flags } = stripRegexSlashes(p)
          if (!new RegExp(source, flags).test(str)) {
            errors.push(`The ${field} field format is invalid.`)
          }
        } catch {
          /* invalid pattern — skip */
        }
        break
      }

      case 'not_regex': {
        try {
          const { source, flags } = stripRegexSlashes(p)
          if (new RegExp(source, flags).test(str)) {
            errors.push(`The ${field} field format is invalid.`)
          }
        } catch {
          /* invalid pattern — skip */
        }
        break
      }

      case 'same':
        if (!looseEquals(value, data[parts[0] ?? ''])) {
          errors.push(`The ${field} and ${humanize(parts[0] ?? '')} fields must match.`)
        }
        break

      case 'different':
        if (looseEquals(value, data[parts[0] ?? ''])) {
          errors.push(`The ${field} and ${humanize(parts[0] ?? '')} fields must be different.`)
        }
        break

      case 'confirmed': {
        const confirmation = ctx.name ? data[`${ctx.name}_confirmation`] : undefined
        if (!looseEquals(value, confirmation)) {
          errors.push(`The ${field} confirmation does not match.`)
        }
        break
      }

      case 'distinct': {
        if (Array.isArray(value)) {
          const seen = new Set<string>()
          let dup = false
          for (const item of value) {
            const key = typeof item === 'object' ? JSON.stringify(item) : String(item)
            if (seen.has(key)) {
              dup = true
              break
            }
            seen.add(key)
          }
          if (dup) errors.push(`The ${field} field has a duplicate value.`)
        }
        break
      }

      case 'date':
        if (parseDate(value) === null) {
          errors.push(`The ${field} field must be a valid date.`)
        }
        break

      case 'after':
      case 'after_or_equal':
      case 'before':
      case 'before_or_equal':
      case 'date_equals': {
        const mine = parseDate(value)
        if (mine === null) {
          errors.push(`The ${field} field must be a valid date.`)
          break
        }
        const other = resolveDateParam(p, data)
        if (other === null) break // unresolvable reference — skip
        const a = mine.getTime()
        const b = other.getTime()
        const label = dateParamLabel(p)
        if (rule.name === 'after' && !(a > b)) {
          errors.push(`The ${field} field must be a date after ${label}.`)
        } else if (rule.name === 'after_or_equal' && !(a >= b)) {
          errors.push(`The ${field} field must be a date after or equal to ${label}.`)
        } else if (rule.name === 'before' && !(a < b)) {
          errors.push(`The ${field} field must be a date before ${label}.`)
        } else if (rule.name === 'before_or_equal' && !(a <= b)) {
          errors.push(`The ${field} field must be a date before or equal to ${label}.`)
        } else if (
          rule.name === 'date_equals' &&
          startOfDay(mine).getTime() !== startOfDay(other).getTime()
        ) {
          errors.push(`The ${field} field must be a date equal to ${label}.`)
        }
        break
      }

      case 'date_format':
        if (typeof value !== 'string' || !p || !matchesDateFormat(value, p)) {
          errors.push(`The ${field} field does not match the format ${p}.`)
        }
        break

      default:
        // Unknown / unsupported rule (file, image, mimes…) — skip silently
        break
    }
  }

  return errors
}
