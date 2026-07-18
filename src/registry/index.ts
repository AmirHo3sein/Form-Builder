import type { ElementCategory, ElementDefinition } from '@/types'
import { fieldElements } from './fields'
import { extraElements } from './extra'
import { staticElements } from './static'
import { structureElements } from './structure'

const all: ElementDefinition[] = [...fieldElements, ...extraElements, ...staticElements, ...structureElements]

const byType = new Map<string, ElementDefinition>(all.map((d) => [d.type, d]))

/** Types that exist only as children of other structures — hidden from the element list */
const HIDDEN_TYPES = new Set(['tab', 'step'])

export function getElementDefinition(type: string): ElementDefinition {
  const def = byType.get(type)
  if (!def) throw new Error(`Unknown element type: ${type}`)
  return def
}

export function hasElementDefinition(type: string): boolean {
  return byType.has(type)
}

export const categories: { key: ElementCategory; label: string }[] = [
  { key: 'fields', label: 'Fields' },
  { key: 'static', label: 'Static' },
  { key: 'structure', label: 'Structure' },
]

export function listElements(category?: ElementCategory, search = ''): ElementDefinition[] {
  const q = search.trim().toLowerCase()
  return all.filter((d) => {
    if (HIDDEN_TYPES.has(d.type)) return false
    if (category && d.category !== category) return false
    if (q && !d.label.toLowerCase().includes(q) && !d.description.toLowerCase().includes(q)) return false
    return true
  })
}

export const allElementDefinitions = all
