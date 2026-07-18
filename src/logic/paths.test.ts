import { describe, expect, it } from 'vitest'
import { getPath, setPath } from './paths'

describe('getPath', () => {
  it('reads a top-level key', () => {
    expect(getPath({ a: 1 }, 'a')).toBe(1)
  })

  it('reads a nested dot path', () => {
    expect(getPath({ a: { b: { c: 42 } } }, 'a.b.c')).toBe(42)
  })

  it('returns undefined for a missing top-level key', () => {
    expect(getPath({ a: 1 }, 'missing')).toBeUndefined()
  })

  it('returns undefined when a middle segment is missing', () => {
    expect(getPath({ a: {} }, 'a.b.c')).toBeUndefined()
  })

  it('returns undefined when a middle segment is not an object (e.g. a string)', () => {
    expect(getPath({ a: 'leaf' }, 'a.b')).toBeUndefined()
  })

  it('does not descend into arrays (arrays are not plain objects)', () => {
    expect(getPath({ a: [1, 2, 3] }, 'a.0')).toBeUndefined()
  })
})

describe('setPath', () => {
  it('sets a top-level key', () => {
    const obj: Record<string, unknown> = {}
    setPath(obj, 'a', 1)
    expect(obj).toEqual({ a: 1 })
  })

  it('creates intermediate objects for a nested path', () => {
    const obj: Record<string, unknown> = {}
    setPath(obj, 'addons.before', 'Prefix')
    expect(obj).toEqual({ addons: { before: 'Prefix' } })
  })

  it('overwrites a non-object intermediate value with an object', () => {
    const obj: Record<string, unknown> = { addons: 'not-an-object' }
    setPath(obj, 'addons.before', 'Prefix')
    expect(obj).toEqual({ addons: { before: 'Prefix' } })
  })

  it('preserves sibling keys when setting a nested value', () => {
    const obj: Record<string, unknown> = { addons: { after: 'Suffix' } }
    setPath(obj, 'addons.before', 'Prefix')
    expect(obj).toEqual({ addons: { before: 'Prefix', after: 'Suffix' } })
  })

  it('deletes a top-level key when value is undefined', () => {
    const obj: Record<string, unknown> = { a: 1, b: 2 }
    setPath(obj, 'a', undefined)
    expect(obj).toEqual({ b: 2 })
  })

  it('deletes a nested key and cleans up an empty parent', () => {
    const obj: Record<string, unknown> = { addons: { before: 'Prefix' } }
    setPath(obj, 'addons.before', undefined)
    expect(obj).toEqual({})
  })

  it('deletes a nested key but keeps the parent when a sibling remains', () => {
    const obj: Record<string, unknown> = { addons: { before: 'Prefix', after: 'Suffix' } }
    setPath(obj, 'addons.before', undefined)
    expect(obj).toEqual({ addons: { after: 'Suffix' } })
  })

  it('is a no-op deleting a path that does not exist', () => {
    const obj: Record<string, unknown> = { a: 1 }
    setPath(obj, 'x.y.z', undefined)
    expect(obj).toEqual({ a: 1 })
  })

  it('cleans up multiple levels of now-empty parents', () => {
    const obj: Record<string, unknown> = { a: { b: { c: 'leaf' } } }
    setPath(obj, 'a.b.c', undefined)
    expect(obj).toEqual({})
  })
})
