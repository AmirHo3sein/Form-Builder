import { describe, expect, it } from 'vitest'
import { filterItems, limitItems } from './_selectCore'
import type { NormalizedItem } from './_items'

const items: NormalizedItem[] = [
  { value: 'us', label: 'United States' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'ca', label: 'Canada' },
  { value: 'de', label: 'Germany' },
]

describe('filterItems', () => {
  it('returns everything for an empty query', () => {
    expect(filterItems(items, '', false)).toEqual(items)
    expect(filterItems(items, '   ', false)).toEqual(items)
  })

  it('loose mode matches the query anywhere in the label, case-insensitively', () => {
    // "ing" only occurs inside "Kingdom", not at the start of any label.
    const result = filterItems(items, 'ing', false)
    expect(result.map((i) => i.value)).toEqual(['uk'])
  })

  it('strict mode matches only labels that START WITH the query', () => {
    const result = filterItems(items, 'United', true)
    expect(result.map((i) => i.value)).toEqual(['us', 'uk'])
  })

  it('strict mode excludes a match that is not a prefix', () => {
    // "ing" appears inside "United Kingdom" but not at the start
    const result = filterItems(items, 'ing', true)
    expect(result).toEqual([])
  })

  it('is case-insensitive in both modes', () => {
    expect(filterItems(items, 'CANADA', false).map((i) => i.value)).toEqual(['ca'])
    expect(filterItems(items, 'canada', true).map((i) => i.value)).toEqual(['ca'])
  })
})

describe('limitItems', () => {
  it('returns all items when no limit is set', () => {
    expect(limitItems(items, undefined)).toEqual(items)
    expect(limitItems(items, null)).toEqual(items)
  })

  it('caps the list to the given limit', () => {
    expect(limitItems(items, 2)).toEqual(items.slice(0, 2))
  })

  it('treats zero/negative/non-numeric limits as "no limit"', () => {
    expect(limitItems(items, 0)).toEqual(items)
    expect(limitItems(items, -5)).toEqual(items)
    expect(limitItems(items, 'not a number')).toEqual(items)
  })

  it('a limit larger than the list just returns the whole list', () => {
    expect(limitItems(items, 100)).toEqual(items)
  })
})
