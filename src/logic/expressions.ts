/**
 * Small expression language for computed values and conditions, e.g.
 *   AGE(birthday) > 18 and create_account == true
 *
 * Grammar (precedence low → high): or, and, not, comparison, + -, * /, unary, primary.
 * Identifiers resolve against the form data context; unknown identifiers -> undefined.
 */

export type ExprValue = string | number | boolean | null | undefined

interface Token {
  type: 'num' | 'str' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma' | 'eof'
  value: string
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  const n = src.length
  const isDigit = (c: string) => c >= '0' && c <= '9'
  const isIdentStart = (c: string) => /[A-Za-z_]/.test(c)
  const isIdentPart = (c: string) => /[A-Za-z0-9_]/.test(c)

  while (i < n) {
    const c = src[i]
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i++
      continue
    }
    if (c === '(') {
      tokens.push({ type: 'lparen', value: c })
      i++
      continue
    }
    if (c === ')') {
      tokens.push({ type: 'rparen', value: c })
      i++
      continue
    }
    if (c === ',') {
      tokens.push({ type: 'comma', value: c })
      i++
      continue
    }
    if (c === "'" || c === '"') {
      const quote = c
      let j = i + 1
      let out = ''
      while (j < n && src[j] !== quote) {
        out += src[j]
        j++
      }
      tokens.push({ type: 'str', value: out })
      i = j + 1
      continue
    }
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1] ?? ''))) {
      let j = i
      while (j < n && /[0-9.]/.test(src[j])) j++
      tokens.push({ type: 'num', value: src.slice(i, j) })
      i = j
      continue
    }
    if (isIdentStart(c)) {
      let j = i
      while (j < n && isIdentPart(src[j])) j++
      // Dotted paths (user.name, address.city) are a single identifier
      // token — but don't swallow a trailing '.' that isn't followed by
      // another identifier segment (e.g. a bare "a." or a decimal-looking
      // typo), so the tokenizer stays permissive on malformed input.
      while (src[j] === '.' && isIdentStart(src[j + 1] ?? '')) {
        j++
        while (j < n && isIdentPart(src[j])) j++
      }
      tokens.push({ type: 'ident', value: src.slice(i, j) })
      i = j
      continue
    }
    // Two-char operators
    const two = src.slice(i, i + 2)
    if (['==', '!=', '>=', '<=', '&&', '||'].includes(two)) {
      tokens.push({ type: 'op', value: two })
      i += 2
      continue
    }
    if ('+-*/<>!'.includes(c)) {
      tokens.push({ type: 'op', value: c })
      i++
      continue
    }
    // Unknown character — skip it permissively
    i++
  }
  tokens.push({ type: 'eof', value: '' })
  return tokens
}

const FUNCTIONS: Record<string, (args: ExprValue[], ctx: Record<string, unknown>) => ExprValue> = {
  AGE: (args) => {
    const d = toDate(args[0])
    if (!d) return null
    const now = new Date()
    let age = now.getFullYear() - d.getFullYear()
    const m = now.getMonth() - d.getMonth()
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
    return age
  },
  TODAY: () => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString().slice(0, 10)
  },
  NOW: () => new Date().toISOString(),
  MIN: (args) => Math.min(...args.map(toNum).filter((n): n is number => n !== null)),
  MAX: (args) => Math.max(...args.map(toNum).filter((n): n is number => n !== null)),
  SUM: (args) => args.map(toNum).reduce((a: number, b) => a + (b ?? 0), 0),
  AVG: (args) => {
    const nums = args.map(toNum).filter((n): n is number => n !== null)
    return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null
  },
  ROUND: (args) => {
    const n = toNum(args[0])
    const d = toNum(args[1]) ?? 0
    if (n === null) return null
    const f = 10 ** d
    return Math.round(n * f) / f
  },
  ABS: (args) => {
    const n = toNum(args[0])
    return n === null ? null : Math.abs(n)
  },
  LEN: (args) => {
    const v = args[0]
    if (Array.isArray(v)) return v.length
    return v == null ? 0 : String(v).length
  },
  EMPTY: (args) => {
    const v = args[0]
    return v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)
  },
  NOT_EMPTY: (args) => !FUNCTIONS.EMPTY(args, {}),
  COUNT: (args) => (Array.isArray(args[0]) ? (args[0] as unknown[]).length : 0),
}

function toNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }
  return null
}

function toDate(v: unknown): Date | null {
  if (v instanceof Date) return v
  if (typeof v === 'string' || typeof v === 'number') {
    const d = new Date(v)
    return Number.isNaN(d.getTime()) ? null : d
  }
  return null
}

class Parser {
  private pos = 0
  private tokens: Token[]
  private data: Record<string, unknown>

  constructor(tokens: Token[], data: Record<string, unknown>) {
    this.tokens = tokens
    this.data = data
  }

  private peek(): Token {
    return this.tokens[this.pos]
  }

  private next(): Token {
    return this.tokens[this.pos++]
  }

  private expect(type: Token['type']) {
    const t = this.next()
    if (t.type !== type) throw new Error(`Expected ${type}, got ${t.type}`)
  }

  parse(): ExprValue {
    const v = this.parseOr()
    if (this.peek().type !== 'eof') {
      throw new Error(`Unexpected trailing token: ${this.peek().value}`)
    }
    return v
  }

  private parseOr(): ExprValue {
    let left = this.parseAnd()
    while (
      (this.peek().type === 'op' && this.peek().value === '||') ||
      (this.peek().type === 'ident' && this.peek().value.toLowerCase() === 'or')
    ) {
      this.next()
      const right = this.parseAnd()
      left = Boolean(left) || Boolean(right)
    }
    return left
  }

  private parseAnd(): ExprValue {
    let left = this.parseNot()
    while (
      (this.peek().type === 'op' && this.peek().value === '&&') ||
      (this.peek().type === 'ident' && this.peek().value.toLowerCase() === 'and')
    ) {
      this.next()
      const right = this.parseNot()
      left = Boolean(left) && Boolean(right)
    }
    return left
  }

  private parseNot(): ExprValue {
    if (
      (this.peek().type === 'op' && this.peek().value === '!') ||
      (this.peek().type === 'ident' && this.peek().value.toLowerCase() === 'not')
    ) {
      this.next()
      return !Boolean(this.parseNot())
    }
    return this.parseComparison()
  }

  private parseComparison(): ExprValue {
    const left = this.parseAdditive()
    const t = this.peek()
    const cmpOps = ['==', '!=', '>', '>=', '<', '<=']
    if (t.type === 'op' && cmpOps.includes(t.value)) {
      this.next()
      const right = this.parseAdditive()
      return compare(t.value, left, right)
    }
    return left
  }

  private parseAdditive(): ExprValue {
    let left = this.parseMultiplicative()
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.next().value
      const right = this.parseMultiplicative()
      if (op === '+') {
        if (typeof left === 'string' || typeof right === 'string') {
          left = String(left ?? '') + String(right ?? '')
        } else {
          left = (toNum(left) ?? 0) + (toNum(right) ?? 0)
        }
      } else {
        left = (toNum(left) ?? 0) - (toNum(right) ?? 0)
      }
    }
    return left
  }

  private parseMultiplicative(): ExprValue {
    let left = this.parseUnary()
    while (this.peek().type === 'op' && (this.peek().value === '*' || this.peek().value === '/')) {
      const op = this.next().value
      const right = this.parseUnary()
      const a = toNum(left) ?? 0
      const b = toNum(right) ?? 0
      left = op === '*' ? a * b : b !== 0 ? a / b : null
    }
    return left
  }

  private parseUnary(): ExprValue {
    if (this.peek().type === 'op' && this.peek().value === '-') {
      this.next()
      const v = toNum(this.parseUnary())
      return v === null ? null : -v
    }
    return this.parsePrimary()
  }

  private parsePrimary(): ExprValue {
    const t = this.next()
    if (t.type === 'num') return Number(t.value)
    if (t.type === 'str') return t.value
    if (t.type === 'lparen') {
      const v = this.parseOr()
      this.expect('rparen')
      return v
    }
    if (t.type === 'ident') {
      const lower = t.value.toLowerCase()
      if (lower === 'true') return true
      if (lower === 'false') return false
      if (lower === 'null') return null
      // Function call?
      if (this.peek().type === 'lparen') {
        this.next()
        const args: ExprValue[] = []
        if (this.peek().type !== 'rparen') {
          args.push(this.parseOr())
          while (this.peek().type === 'comma') {
            this.next()
            args.push(this.parseOr())
          }
        }
        this.expect('rparen')
        const fn = FUNCTIONS[t.value.toUpperCase()]
        return fn ? fn(args, this.data) : null
      }
      // Constants
      if (t.value === 'PI') return Math.PI
      if (t.value === 'E') return Math.E
      // Identifier -> data lookup (dot paths supported)
      return lookup(this.data, t.value) as ExprValue
    }
    throw new Error(`Unexpected token: ${t.type}`)
  }
}

function lookup(data: Record<string, unknown>, path: string): unknown {
  if (path in data) return data[path]
  if (!path.includes('.')) return undefined
  let cur: unknown = data
  for (const part of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[part]
  }
  return cur
}

function compare(op: string, a: ExprValue, b: ExprValue): boolean {
  const na = toNum(a)
  const nb = toNum(b)
  const bothNumeric = na !== null && nb !== null
  switch (op) {
    case '==':
      return bothNumeric ? na === nb : a === b
    case '!=':
      return bothNumeric ? na !== nb : a !== b
    case '>':
      return bothNumeric ? na > nb : String(a ?? '') > String(b ?? '')
    case '>=':
      return bothNumeric ? na >= nb : String(a ?? '') >= String(b ?? '')
    case '<':
      return bothNumeric ? na < nb : String(a ?? '') < String(b ?? '')
    case '<=':
      return bothNumeric ? na <= nb : String(a ?? '') <= String(b ?? '')
    default:
      return false
  }
}

/** Evaluate an expression string against form data. Throws on syntax errors. */
export function evaluateExpression(expr: string, data: Record<string, unknown>): ExprValue {
  const tokens = tokenize(expr)
  const parser = new Parser(tokens, data)
  return parser.parse()
}

/** Evaluate an expression, swallowing errors and coercing to boolean (used for conditions). */
export function evaluateExpressionAsBoolean(expr: string, data: Record<string, unknown>): boolean {
  try {
    return Boolean(evaluateExpression(expr, data))
  } catch {
    return true // malformed expression -> permissive, matches conditions.ts convention
  }
}

export const EXPRESSION_FUNCTIONS = Object.keys(FUNCTIONS).sort()

export const EXPRESSION_CHEAT_SHEET = `Functions: ${EXPRESSION_FUNCTIONS.join(', ')}, PI, E
Operators: and, or, not, == != > >= < <=, + - * /, ( )
Example: AGE(birthday) > 18 and create_account == true`
