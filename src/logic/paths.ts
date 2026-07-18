/**
 * Dot-path helpers for reading/writing nested schema options
 * (e.g. 'addons.before', 'labels.on', 'controls.sort', 'buttons.next').
 *
 * `setPath` with `value === undefined` deletes the leaf key and cleans up
 * parent objects that become empty as a result.
 */

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v != null && typeof v === 'object' && !Array.isArray(v)
}

export function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj
  for (const part of path.split('.')) {
    if (!isPlainObject(cur)) return undefined
    cur = cur[part]
  }
  return cur
}

export function setPath(
  obj: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const parts = path.split('.')
  const last = parts[parts.length - 1]!

  if (value === undefined) {
    // Walk down without creating anything; bail if the path doesn't exist.
    const chain: Record<string, unknown>[] = [obj]
    let cur: Record<string, unknown> = obj
    for (let i = 0; i < parts.length - 1; i++) {
      const next = cur[parts[i]!]
      if (!isPlainObject(next)) return
      cur = next
      chain.push(cur)
    }
    delete cur[last]
    // Clean up empty parent objects, innermost first.
    for (let i = chain.length - 1; i > 0; i--) {
      const child = chain[i]!
      if (Object.keys(child).length > 0) break
      delete chain[i - 1]![parts[i - 1]!]
    }
    return
  }

  let cur = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i]!
    if (!isPlainObject(cur[key])) cur[key] = {}
    cur = cur[key] as Record<string, unknown>
  }
  cur[last] = value
}
