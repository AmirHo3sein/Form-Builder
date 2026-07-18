import { describe, expect, it } from 'vitest'
import { parseRules, ruleName, ruleParams, validateValue } from './validation'

function errorsFor(
  value: unknown,
  rules: string | string[] | undefined,
  ctx: Partial<Parameters<typeof validateValue>[2]> = {},
) {
  return validateValue(value, rules, { data: {}, ...ctx })
}

describe('parseRules / ruleName / ruleParams', () => {
  it('splits a pipe string into rule tokens', () => {
    expect(parseRules('required|min:2')).toEqual([
      { name: 'required', params: '' },
      { name: 'min', params: '2' },
    ])
  })

  it('takes array items verbatim, protecting "|" inside e.g. regex', () => {
    expect(parseRules(['required', 'regex:/^(red|blue)$/'])).toEqual([
      { name: 'required', params: '' },
      { name: 'regex', params: '/^(red|blue)$/' },
    ])
  })

  it('returns an empty list for undefined/null', () => {
    expect(parseRules(undefined)).toEqual([])
    expect(parseRules(null)).toEqual([])
  })

  it('ruleName / ruleParams split on the first colon only', () => {
    expect(ruleName('between:1,10')).toBe('between')
    expect(ruleParams('between:1,10')).toBe('1,10')
    expect(ruleParams('required')).toBe('')
  })
})

describe('validateValue — empty values', () => {
  it('required on an empty value errors', () => {
    expect(errorsFor('', 'required')).toEqual(['The Value field is required.'])
    expect(errorsFor(undefined, 'required')).toHaveLength(1)
    expect(errorsFor([], 'required')).toHaveLength(1)
  })

  it('nullable short-circuits all other rules when empty', () => {
    expect(errorsFor('', ['nullable', 'email'])).toEqual([])
  })

  it('a non-required, non-nullable empty value produces no errors', () => {
    expect(errorsFor('', 'email')).toEqual([])
  })

  it('accepted on an empty/false value errors', () => {
    expect(errorsFor(false, 'accepted')).toEqual(['The Value must be accepted.'])
  })

  it('uses fieldName over humanized name in messages', () => {
    expect(errorsFor('', 'required', { fieldName: 'Email address' })).toEqual([
      'The Email address field is required.',
    ])
  })

  it('humanizes the field name when no fieldName is given', () => {
    expect(errorsFor('', 'required', { name: 'first_name' })).toEqual([
      'The First name field is required.',
    ])
  })
})

describe('validateValue — conditional rules via ruleConditions', () => {
  it('required is skipped when its condition is false', () => {
    const errors = errorsFor('', 'required', {
      data: { country: 'CA' },
      ruleConditions: { required: [['country', '==', 'US']] },
    })
    expect(errors).toEqual([])
  })

  it('required still applies when its condition is true', () => {
    const errors = errorsFor('', 'required', {
      data: { country: 'US' },
      ruleConditions: { required: [['country', '==', 'US']] },
    })
    expect(errors).toEqual(['The Value field is required.'])
  })

  it('required applies unconditionally when there is no entry in ruleConditions', () => {
    expect(errorsFor('', 'required', { ruleConditions: {} })).toHaveLength(1)
  })

  it('supports an expression string as the rule condition', () => {
    const errors = errorsFor('', 'required', {
      data: { age: 10 },
      ruleConditions: { required: 'age >= 18' },
    })
    expect(errors).toEqual([])
  })
})

describe('validateValue — type rules', () => {
  it('email', () => {
    expect(errorsFor('a@b.com', 'email')).toEqual([])
    expect(errorsFor('not-an-email', 'email')).toHaveLength(1)
  })

  it('url', () => {
    expect(errorsFor('https://example.com', 'url')).toEqual([])
    expect(errorsFor('not a url', 'url')).toHaveLength(1)
  })

  it('uuid', () => {
    expect(errorsFor('550e8400-e29b-41d4-a716-446655440000', 'uuid')).toEqual([])
    expect(errorsFor('not-a-uuid', 'uuid')).toHaveLength(1)
  })

  it('integer', () => {
    expect(errorsFor(5, 'integer')).toEqual([])
    expect(errorsFor('5', 'integer')).toEqual([])
    expect(errorsFor(5.5, 'integer')).toHaveLength(1)
    expect(errorsFor('abc', 'integer')).toHaveLength(1)
  })

  it('numeric', () => {
    expect(errorsFor('42', 'numeric')).toEqual([])
    expect(errorsFor('abc', 'numeric')).toHaveLength(1)
  })

  it('boolean', () => {
    expect(errorsFor(true, 'boolean')).toEqual([])
    expect(errorsFor('true', 'boolean')).toEqual([])
    expect(errorsFor('yes', 'boolean')).toHaveLength(1)
  })

  it('string / array', () => {
    expect(errorsFor('x', 'string')).toEqual([])
    expect(errorsFor(5, 'string')).toHaveLength(1)
    expect(errorsFor([1, 2], 'array')).toEqual([])
    expect(errorsFor('x', 'array')).toHaveLength(1)
  })

  it('alpha / alpha_num / alpha_dash', () => {
    expect(errorsFor('abcDEF', 'alpha')).toEqual([])
    expect(errorsFor('abc123', 'alpha')).toHaveLength(1)
    expect(errorsFor('abc123', 'alpha_num')).toEqual([])
    expect(errorsFor('abc-123_x', 'alpha_dash')).toEqual([])
  })
})

describe('validateValue — size rules (min/max/between/size)', () => {
  it('min/max on a string measure length', () => {
    expect(errorsFor('ab', 'min:3')).toHaveLength(1)
    expect(errorsFor('abc', 'min:3')).toEqual([])
    expect(errorsFor('abcd', 'max:3')).toHaveLength(1)
  })

  it('min/max on a number measure value', () => {
    expect(errorsFor(5, ['numeric', 'min:10'])).toHaveLength(1)
    expect(errorsFor(15, ['numeric', 'max:10'])).toHaveLength(1)
    expect(errorsFor(10, ['numeric', 'min:10', 'max:10'])).toEqual([])
  })

  it('min/max on an array measure item count', () => {
    expect(errorsFor([1], 'min:2')).toHaveLength(1)
    expect(errorsFor([1, 2], 'min:2')).toEqual([])
    expect(errorsFor([1, 2, 3], 'max:2')).toHaveLength(1)
  })

  it('between', () => {
    expect(errorsFor('abcd', 'between:1,3')).toHaveLength(1)
    expect(errorsFor('ab', 'between:1,3')).toEqual([])
  })

  it('size requires an exact measure', () => {
    expect(errorsFor('abc', 'size:3')).toEqual([])
    expect(errorsFor('abcd', 'size:3')).toHaveLength(1)
  })

  it('digits requires an exact digit count', () => {
    expect(errorsFor('1234', 'digits:4')).toEqual([])
    expect(errorsFor('123', 'digits:4')).toHaveLength(1)
    expect(errorsFor('12a4', 'digits:4')).toHaveLength(1)
  })

  it('digits_between', () => {
    expect(errorsFor('123', 'digits_between:2,4')).toEqual([])
    expect(errorsFor('1', 'digits_between:2,4')).toHaveLength(1)
  })
})

describe('validateValue — field-reference rules', () => {
  it('gt/gte/lt/lte compare numeric values against a referenced field', () => {
    expect(errorsFor(10, 'gt:min_age', { data: { min_age: 5 } })).toEqual([])
    expect(errorsFor(3, 'gt:min_age', { data: { min_age: 5 } })).toHaveLength(1)
    expect(errorsFor(5, 'gte:min_age', { data: { min_age: 5 } })).toEqual([])
    expect(errorsFor(5, 'lt:max_age', { data: { max_age: 10 } })).toEqual([])
    expect(errorsFor(5, 'lte:max_age', { data: { max_age: 5 } })).toEqual([])
  })

  it('gt/gte/lt/lte fall back to size comparison for non-numeric referenced values', () => {
    // Regression: previously coerced the referenced value with toNumber()
    // only, so a non-numeric reference (string/array) always failed.
    expect(errorsFor('abcd', 'gt:start', { data: { start: 'abc' } })).toEqual([]) // 4 > 3
    expect(errorsFor('ab', 'gt:start', { data: { start: 'abc' } })).toHaveLength(1) // 2 > 3 false
    expect(errorsFor([1, 2, 3], 'gt:other', { data: { other: [1] } })).toEqual([]) // 3 > 1
  })

  it('same / different compare against another field', () => {
    expect(errorsFor('secret', 'same:password', { data: { password: 'secret' } })).toEqual([])
    expect(errorsFor('secret', 'same:password', { data: { password: 'other' } })).toHaveLength(1)
    expect(errorsFor('a', 'different:b', { data: { b: 'a' } })).toHaveLength(1)
    expect(errorsFor('a', 'different:b', { data: { b: 'z' } })).toEqual([])
  })

  it('confirmed compares against `${name}_confirmation`', () => {
    expect(
      errorsFor('secret', 'confirmed', { name: 'password', data: { password_confirmation: 'secret' } }),
    ).toEqual([])
    expect(
      errorsFor('secret', 'confirmed', { name: 'password', data: { password_confirmation: 'nope' } }),
    ).toHaveLength(1)
  })

  it('confirmed/same do not treat a missing reference as matching the literal string "undefined"', () => {
    // Regression: looseEquals lacked a null/undefined guard, so
    // looseEquals('undefined', undefined) was true via String() coercion.
    expect(errorsFor('undefined', 'confirmed', { name: 'password', data: {} })).toHaveLength(1)
    expect(errorsFor('undefined', 'same:other', { data: {} })).toHaveLength(1)
  })

  it('in / not_in', () => {
    expect(errorsFor('red', 'in:red,green,blue')).toEqual([])
    expect(errorsFor('purple', 'in:red,green,blue')).toHaveLength(1)
    expect(errorsFor('purple', 'not_in:red,green,blue')).toEqual([])
    expect(errorsFor('red', 'not_in:red,green,blue')).toHaveLength(1)
  })
})

describe('validateValue — regex', () => {
  it('regex must match', () => {
    expect(errorsFor('abc123', 'regex:/^[a-z]+\\d+$/')).toEqual([])
    expect(errorsFor('123abc', 'regex:/^[a-z]+\\d+$/')).toHaveLength(1)
  })

  it('not_regex must NOT match', () => {
    expect(errorsFor('123abc', 'not_regex:/^[a-z]+$/')).toEqual([])
    expect(errorsFor('abc', 'not_regex:/^[a-z]+$/')).toHaveLength(1)
  })

  it('an invalid pattern is skipped rather than throwing', () => {
    expect(() => errorsFor('x', 'regex:/(/')).not.toThrow()
  })
})

describe('validateValue — distinct', () => {
  it('flags duplicate primitive values', () => {
    expect(errorsFor(['a', 'b', 'a'], 'distinct')).toHaveLength(1)
    expect(errorsFor(['a', 'b', 'c'], 'distinct')).toEqual([])
  })

  it('flags duplicate object values by deep equality', () => {
    expect(errorsFor([{ id: 1 }, { id: 1 }], 'distinct')).toHaveLength(1)
  })
})

describe('validateValue — dates', () => {
  it('date requires a parseable date', () => {
    expect(errorsFor('2024-01-01', 'date')).toEqual([])
    expect(errorsFor('not a date', 'date')).toHaveLength(1)
  })

  it("after/before against 'today' use LOCAL midnight for date-only values", () => {
    // Regression: date-only strings used to parse as UTC midnight while
    // 'today' was computed as local midnight, skewing the comparison by the
    // timezone offset (wrong verdict in any non-UTC zone).
    const today = new Date()
    const iso = (d: Date) => d.toISOString().slice(0, 10)

    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    expect(errorsFor(iso(tomorrow), 'after:today')).toEqual([])
    expect(errorsFor(iso(today), 'after:today')).toHaveLength(1)
    expect(errorsFor(iso(yesterday), 'before:today')).toEqual([])
    expect(errorsFor(iso(today), 'before:today')).toHaveLength(1)
    expect(errorsFor(iso(today), 'date_equals:today')).toEqual([])
    expect(errorsFor(iso(today), 'after_or_equal:today')).toEqual([])
    expect(errorsFor(iso(today), 'before_or_equal:today')).toEqual([])
  })

  it('after/before against another date field', () => {
    expect(errorsFor('2024-06-01', 'after:start_date', { data: { start_date: '2024-01-01' } })).toEqual([])
    expect(errorsFor('2023-01-01', 'after:start_date', { data: { start_date: '2024-01-01' } })).toHaveLength(1)
  })

  it('date_format validates against a simple token pattern', () => {
    expect(errorsFor('2024-01-31', 'date_format:YYYY-MM-DD')).toEqual([])
    expect(errorsFor('31/01/2024', 'date_format:YYYY-MM-DD')).toHaveLength(1)
  })
})

describe('validateValue — multiple rules accumulate independent errors', () => {
  it('collects one message per failing rule', () => {
    const errors = errorsFor('a', ['email', 'min:5'])
    expect(errors).toHaveLength(2)
  })

  it('an unknown/unsupported rule is silently skipped', () => {
    expect(errorsFor('anything', 'some_unknown_rule')).toEqual([])
  })
})
