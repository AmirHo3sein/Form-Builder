import { describe, expect, it } from 'vitest'
import {
  conditionTargets,
  evaluateConditionValue,
  evaluateConditions,
  renameConditionField,
} from './conditions'

describe('evaluateConditions — basics', () => {
  it('is visible (true) when there are no conditions', () => {
    expect(evaluateConditions(undefined, {})).toBe(true)
    expect(evaluateConditions([], {})).toBe(true)
  })

  it('is permissive for malformed entries', () => {
    expect(evaluateConditions('not-an-array' as unknown, {})).toBe(true)
    expect(evaluateConditions([null, 42, {}], {})).toBe(true)
  })

  it('shorthand [field, value] passes on equality', () => {
    expect(evaluateConditions([['country', 'US']], { country: 'US' })).toBe(true)
    expect(evaluateConditions([['country', 'US']], { country: 'CA' })).toBe(false)
  })

  it('unary [field] means "not empty"', () => {
    expect(evaluateConditions([['name']], { name: 'Amir' })).toBe(true)
    expect(evaluateConditions([['name']], { name: '' })).toBe(false)
    expect(evaluateConditions([['name']], {})).toBe(false)
  })

  it('a missing field fails a well-formed condition', () => {
    expect(evaluateConditions([['country', '==', 'US']], {})).toBe(false)
  })
})

describe('evaluateConditions — operators', () => {
  const data = { age: 25, name: 'Amir', tags: ['a', 'b'] }

  it('== / !=', () => {
    expect(evaluateConditions([['age', '==', 25]], data)).toBe(true)
    expect(evaluateConditions([['age', '!=', 25]], data)).toBe(false)
    expect(evaluateConditions([['age', '!=', 30]], data)).toBe(true)
  })

  it('numeric comparisons coerce numeric strings', () => {
    expect(evaluateConditions([['age', '>', '18']], data)).toBe(true)
    expect(evaluateConditions([['age', '>=', 25]], data)).toBe(true)
    expect(evaluateConditions([['age', '<', 25]], data)).toBe(false)
    expect(evaluateConditions([['age', '<=', 25]], data)).toBe(true)
  })

  it('empty / not_empty', () => {
    expect(evaluateConditions([['missing', 'empty']], data)).toBe(true)
    expect(evaluateConditions([['name', 'not_empty']], data)).toBe(true)
  })

  it('starts with / ends with / contains', () => {
    expect(evaluateConditions([['name', '^', 'Am']], data)).toBe(true)
    expect(evaluateConditions([['name', '$', 'ir']], data)).toBe(true)
    expect(evaluateConditions([['name', '*', 'mi']], data)).toBe(true)
    expect(evaluateConditions([['name', '^', 'zz']], data)).toBe(false)
  })

  it('contains (*) works element-wise on array fields', () => {
    expect(evaluateConditions([['tags', '*', 'a']], data)).toBe(true)
    expect(evaluateConditions([['tags', '*', 'z']], data)).toBe(false)
  })

  it('between', () => {
    expect(evaluateConditions([['age', 'between', [18, 30]]], data)).toBe(true)
    expect(evaluateConditions([['age', 'between', [30, 40]]], data)).toBe(false)
  })
})

describe('evaluateConditions — multi-value fields (checkbox groups / multiselect)', () => {
  it('in matches when ANY selected value overlaps the expected list', () => {
    const data = { interests: ['vue', 'react'] }
    expect(evaluateConditions([['interests', 'in', ['vue', 'svelte']]], data)).toBe(true)
    expect(evaluateConditions([['interests', 'in', ['angular']]], data)).toBe(false)
  })

  it('== against an array field checks overlap, not whole-array identity', () => {
    // Regression: previously compared the whole array via String(), so a
    // 2+ item selection could never match even when every value was allowed.
    const data = { interests: ['vue', 'react'] }
    expect(evaluateConditions([['interests', '==', ['vue', 'react', 'svelte']]], data)).toBe(true)
  })

  it('not_in is true only when none of the selected values are in the list', () => {
    const data = { interests: ['vue', 'react'] }
    expect(evaluateConditions([['interests', 'not_in', ['angular']]], data)).toBe(true)
    expect(evaluateConditions([['interests', 'not_in', ['vue']]], data)).toBe(false)
  })

  it('a single-item array selection still matches via shorthand equality', () => {
    const data = { interests: ['vue'] }
    expect(evaluateConditions([['interests', 'vue']], data)).toBe(true)
  })
})

describe('evaluateConditions — AND / OR composition', () => {
  it('top-level entries are ANDed', () => {
    const conditions = [
      ['country', '==', 'US'],
      ['age', '>=', 18],
    ]
    expect(evaluateConditions(conditions, { country: 'US', age: 20 })).toBe(true)
    expect(evaluateConditions(conditions, { country: 'US', age: 10 })).toBe(false)
  })

  it('an entry that is itself an array of tuples is an OR group', () => {
    const conditions = [
      [
        ['plan', '==', 'pro'],
        ['plan', '==', 'enterprise'],
      ],
    ]
    expect(evaluateConditions(conditions, { plan: 'pro' })).toBe(true)
    expect(evaluateConditions(conditions, { plan: 'enterprise' })).toBe(true)
    expect(evaluateConditions(conditions, { plan: 'free' })).toBe(false)
  })

  it('OR groups combine with AND at the top level', () => {
    const conditions = [
      [
        ['plan', '==', 'pro'],
        ['plan', '==', 'enterprise'],
      ],
      ['active', '==', true],
    ]
    expect(evaluateConditions(conditions, { plan: 'pro', active: true })).toBe(true)
    expect(evaluateConditions(conditions, { plan: 'pro', active: false })).toBe(false)
  })
})

describe('evaluateConditionValue', () => {
  it('delegates to evaluateConditions for arrays', () => {
    expect(evaluateConditionValue([['a', '==', 1]], { a: 1 })).toBe(true)
    expect(evaluateConditionValue([['a', '==', 1]], { a: 2 })).toBe(false)
  })

  it('treats an empty/blank string as permissive (no condition)', () => {
    expect(evaluateConditionValue('', {})).toBe(true)
    expect(evaluateConditionValue('   ', {})).toBe(true)
  })

  it('evaluates a non-empty string as an expression', () => {
    expect(evaluateConditionValue('age >= 18', { age: 20 })).toBe(true)
    expect(evaluateConditionValue('age >= 18', { age: 10 })).toBe(false)
  })

  it('falls back permissively for a malformed expression string', () => {
    expect(evaluateConditionValue('this is not valid ((', {})).toBe(true)
  })
})

describe('conditionTargets', () => {
  it('lists field names referenced in flat AND conditions', () => {
    expect(conditionTargets([['country', '==', 'US'], ['age', '>=', 18]])).toEqual(['country', 'age'])
  })

  it('lists field names referenced inside OR groups too', () => {
    const conditions = [[['plan', '==', 'pro'], ['plan', '==', 'enterprise']]]
    expect(conditionTargets(conditions)).toEqual(['plan'])
  })

  it('de-duplicates repeated field names', () => {
    expect(conditionTargets([['a', '==', 1], ['a', '!=', 2]])).toEqual(['a'])
  })

  it('returns an empty array for non-array input', () => {
    expect(conditionTargets(undefined)).toEqual([])
  })
})

describe('renameConditionField', () => {
  it('renames a flat tuple field reference', () => {
    const before = [['old_name', '==', 'US']]
    expect(renameConditionField(before, 'old_name', 'new_name')).toEqual([['new_name', '==', 'US']])
  })

  it('leaves tuples referencing a different field untouched', () => {
    const before = [['other', '==', 'US']]
    expect(renameConditionField(before, 'old_name', 'new_name')).toEqual([['other', '==', 'US']])
  })

  it('renames references inside OR groups', () => {
    const before = [[['old_name', '==', 'pro'], ['old_name', '==', 'enterprise']]]
    expect(renameConditionField(before, 'old_name', 'new_name')).toEqual([
      [['new_name', '==', 'pro'], ['new_name', '==', 'enterprise']],
    ])
  })

  it('renaming preserves evaluation behavior end to end', () => {
    const before = [['old_name', '==', 'US']]
    const after = renameConditionField(before, 'old_name', 'new_name')
    expect(evaluateConditions(after, { new_name: 'US' })).toBe(true)
    expect(evaluateConditions(before, { new_name: 'US' })).toBe(false) // stale reference no longer matches
  })

  it('passes through non-array input unchanged', () => {
    expect(renameConditionField('not-an-array' as unknown, 'a', 'b')).toBe('not-an-array')
  })
})
