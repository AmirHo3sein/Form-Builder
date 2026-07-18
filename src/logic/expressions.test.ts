import { describe, expect, it } from 'vitest'
import { evaluateExpression, evaluateExpressionAsBoolean } from './expressions'

describe('evaluateExpression — arithmetic & precedence', () => {
  it('respects * / before + -', () => {
    expect(evaluateExpression('2 + 3 * 4', {})).toBe(14)
  })

  it('supports parentheses', () => {
    expect(evaluateExpression('(2 + 3) * 4', {})).toBe(20)
  })

  it('supports unary minus', () => {
    expect(evaluateExpression('-5 + 10', {})).toBe(5)
  })

  it('division by zero returns null rather than throwing', () => {
    expect(evaluateExpression('1 / 0', {})).toBeNull()
  })
})

describe('evaluateExpression — comparisons', () => {
  it('numeric comparisons', () => {
    expect(evaluateExpression('5 > 3', {})).toBe(true)
    expect(evaluateExpression('5 >= 5', {})).toBe(true)
    expect(evaluateExpression('5 < 3', {})).toBe(false)
    expect(evaluateExpression('5 <= 4', {})).toBe(false)
  })

  it('equality across numeric-looking strings and numbers', () => {
    expect(evaluateExpression('age == 25', { age: '25' })).toBe(true)
  })

  it('non-numeric string equality falls back to strict string compare', () => {
    expect(evaluateExpression('name == "Amir"', { name: 'Amir' })).toBe(true)
    expect(evaluateExpression('name != "Amir"', { name: 'Sara' })).toBe(true)
  })
})

describe('evaluateExpression — logical operators', () => {
  it('and / or / not keywords', () => {
    expect(evaluateExpression('true and false', {})).toBe(false)
    expect(evaluateExpression('true or false', {})).toBe(true)
    expect(evaluateExpression('not false', {})).toBe(true)
  })

  it('&& / || / ! symbols work identically', () => {
    expect(evaluateExpression('true && false', {})).toBe(false)
    expect(evaluateExpression('true || false', {})).toBe(true)
    expect(evaluateExpression('!false', {})).toBe(true)
  })

  it('and binds tighter than or', () => {
    // false or (true and true) -> true
    expect(evaluateExpression('false or true and true', {})).toBe(true)
  })
})

describe('evaluateExpression — identifiers & data lookup', () => {
  it('resolves a top-level identifier from data', () => {
    expect(evaluateExpression('active', { active: true })).toBe(true)
  })

  it('resolves a dotted path from data', () => {
    expect(evaluateExpression('user.name', { user: { name: 'Amir' } })).toBe('Amir')
  })

  it('an unknown identifier resolves to undefined, not an error', () => {
    expect(evaluateExpression('unknown_field', {})).toBeUndefined()
  })

  it('string concatenation with +', () => {
    expect(evaluateExpression('name + " test"', { name: 'Amir' })).toBe('Amir test')
  })
})

describe('evaluateExpression — built-in functions', () => {
  it('AGE computes whole years from a date', () => {
    const twentyYearsAgo = new Date()
    twentyYearsAgo.setFullYear(twentyYearsAgo.getFullYear() - 20)
    const iso = twentyYearsAgo.toISOString().slice(0, 10)
    expect(evaluateExpression(`AGE("${iso}")`, {})).toBe(20)
  })

  it('AGE(birthday) > 18 and create_account == true — the documented example', () => {
    const data = { birthday: '2000-01-01', create_account: true }
    expect(evaluateExpression('AGE(birthday) > 18 and create_account == true', data)).toBe(true)
  })

  it('MIN / MAX / SUM / AVG', () => {
    expect(evaluateExpression('MIN(3, 1, 2)', {})).toBe(1)
    expect(evaluateExpression('MAX(3, 1, 2)', {})).toBe(3)
    expect(evaluateExpression('SUM(1, 2, 3)', {})).toBe(6)
    expect(evaluateExpression('AVG(2, 4, 6)', {})).toBe(4)
  })

  it('ROUND with a precision argument', () => {
    expect(evaluateExpression('ROUND(3.14159, 2)', {})).toBe(3.14)
    expect(evaluateExpression('ROUND(3.7)', {})).toBe(4)
  })

  it('ABS and LEN', () => {
    expect(evaluateExpression('ABS(-5)', {})).toBe(5)
    expect(evaluateExpression('LEN(name)', { name: 'Amir' })).toBe(4)
  })

  it('EMPTY / NOT_EMPTY', () => {
    expect(evaluateExpression('EMPTY(name)', { name: '' })).toBe(true)
    expect(evaluateExpression('NOT_EMPTY(name)', { name: 'Amir' })).toBe(true)
  })

  it('PI and E constants', () => {
    expect(evaluateExpression('PI', {})).toBeCloseTo(Math.PI)
    expect(evaluateExpression('E', {})).toBeCloseTo(Math.E)
  })
})

describe('evaluateExpression — malformed input', () => {
  it('throws on an unmatched opening paren', () => {
    expect(() => evaluateExpression('(1 + 2', {})).toThrow()
  })

  it('throws on trailing garbage after a complete expression', () => {
    // Regression: the parser used to silently stop at the first unparsable
    // token instead of rejecting the whole expression, so garbage input
    // evaluated to `undefined` (falsy) instead of raising an error.
    expect(() => evaluateExpression('this is $$$ garbage (((', {})).toThrow()
  })
})

describe('evaluateExpressionAsBoolean', () => {
  it('coerces a truthy/falsy result to boolean', () => {
    expect(evaluateExpressionAsBoolean('1 + 1', {})).toBe(true) // 2 is truthy
    expect(evaluateExpressionAsBoolean('0', {})).toBe(false)
  })

  it('is permissive (true) for a malformed expression', () => {
    expect(evaluateExpressionAsBoolean('this is $$$ garbage (((', {})).toBe(true)
    expect(evaluateExpressionAsBoolean('(1 + 2', {})).toBe(true)
  })
})
