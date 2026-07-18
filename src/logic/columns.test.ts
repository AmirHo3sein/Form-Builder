import { describe, expect, it } from 'vitest'
import { breakpointKeyFor, clampSpan, resolveColSpan } from './columns'

describe('clampSpan', () => {
  it('clamps within 1-12', () => {
    expect(clampSpan(0)).toBe(1)
    expect(clampSpan(-5)).toBe(1)
    expect(clampSpan(15)).toBe(12)
  })

  it('rounds fractional values', () => {
    expect(clampSpan(6.4)).toBe(6)
    expect(clampSpan(6.6)).toBe(7)
  })
})

describe('breakpointKeyFor', () => {
  it('maps device to the matching ColumnsConfig breakpoint key', () => {
    expect(breakpointKeyFor('mobile')).toBe('default')
    expect(breakpointKeyFor('tablet')).toBe('sm')
    expect(breakpointKeyFor('desktop')).toBe('lg')
  })
})

describe('resolveColSpan', () => {
  it('accepts a plain number regardless of device', () => {
    expect(resolveColSpan(6, 'mobile')).toBe(6)
    expect(resolveColSpan(6, 'desktop')).toBe(6)
  })

  it('reads the exact breakpoint for each device', () => {
    const columns = { default: { container: 12 }, sm: { container: 6 }, lg: { container: 4 } }
    expect(resolveColSpan(columns, 'mobile')).toBe(12)
    expect(resolveColSpan(columns, 'tablet')).toBe(6)
    expect(resolveColSpan(columns, 'desktop')).toBe(4)
  })

  it('tablet falls back to default when sm is unset', () => {
    const columns = { default: { container: 8 } }
    expect(resolveColSpan(columns, 'tablet')).toBe(8)
  })

  it('desktop falls back to sm, then default', () => {
    expect(resolveColSpan({ default: { container: 8 } }, 'desktop')).toBe(8)
    expect(resolveColSpan({ default: { container: 8 }, sm: { container: 6 } }, 'desktop')).toBe(6)
  })

  it('falls back to the form-level default columns when the element has none', () => {
    expect(resolveColSpan(undefined, 'mobile', { default: { container: 6 } })).toBe(6)
  })

  it("the element's own columns take priority over the form-level default", () => {
    expect(resolveColSpan({ default: { container: 4 } }, 'mobile', { default: { container: 6 } })).toBe(4)
  })

  it('defaults to 12 when nothing is set anywhere', () => {
    expect(resolveColSpan(undefined, 'mobile')).toBe(12)
    expect(resolveColSpan({}, 'desktop', {})).toBe(12)
  })

  it('clamps an out-of-range configured span', () => {
    expect(resolveColSpan(20, 'mobile')).toBe(12)
    expect(resolveColSpan(0, 'mobile')).toBe(1)
  })
})
