import type { ColumnsConfig, Device } from '@/types'

const BREAKPOINT_KEY: Record<Device, keyof ColumnsConfig> = {
  mobile: 'default',
  tablet: 'sm',
  desktop: 'lg',
}

export function breakpointKeyFor(device: Device): keyof ColumnsConfig {
  return BREAKPOINT_KEY[device]
}

export function clampSpan(n: number): number {
  return Math.min(12, Math.max(1, Math.round(n)))
}

function pickContainer(columns: unknown, device: Device): number | undefined {
  if (typeof columns === 'number') return columns
  if (columns && typeof columns === 'object') {
    const c = columns as ColumnsConfig
    if (device === 'mobile') return c.default?.container
    if (device === 'tablet') return c.sm?.container ?? c.default?.container
    return c.lg?.container ?? c.sm?.container ?? c.default?.container
  }
  return undefined
}

/**
 * Column span (1-12) for an element in the current breakpoint, falling back
 * to the form-level default columns before finally defaulting to 12.
 */
export function resolveColSpan(
  columns: unknown,
  device: Device,
  formColumns?: unknown,
): number {
  const pick = pickContainer(columns, device) ?? pickContainer(formColumns, device)
  return typeof pick === 'number' ? clampSpan(pick) : 12
}
