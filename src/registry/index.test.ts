import { describe, expect, it } from 'vitest'
import {
  allElementDefinitions,
  categories,
  getElementDefinition,
  hasElementDefinition,
  listElements,
} from './index'

// Every editor-mode preview component lives at
// src/components/canvas/previews/<type>.vue and is resolved at runtime via
// import.meta.glob('./previews/*.vue') in ElementWrapper.vue. A registry
// entry with no matching file silently falls back to a generic
// "Missing preview" placeholder in the running app — this test catches that
// at commit time instead of when someone drops the element on the canvas.
const previewModules = import.meta.glob('../components/canvas/previews/*.vue')
const previewTypes = new Set(
  Object.keys(previewModules).map((path) => path.split('/').pop()!.replace(/\.vue$/, '')),
)

describe('registry completeness', () => {
  it('every registered element type has a matching preview component', () => {
    const missing = allElementDefinitions
      .map((d) => d.type)
      .filter((type) => !previewTypes.has(type))
    expect(missing).toEqual([])
  })

  it('every element type is unique (no duplicate registrations)', () => {
    const types = allElementDefinitions.map((d) => d.type)
    expect(new Set(types).size).toBe(types.length)
  })

  it('every element definition declares at least one config section', () => {
    const withoutSections = allElementDefinitions.filter((d) => d.sections.length === 0)
    expect(withoutSections.map((d) => d.type)).toEqual([])
  })

  it('container elements provide default children only when they declare one', () => {
    for (const def of allElementDefinitions) {
      if (def.container && def.defaultChildren) {
        expect(def.defaultChildren().length).toBeGreaterThan(0)
      }
    }
  })
})

describe('getElementDefinition / hasElementDefinition', () => {
  it('returns the definition for a known type', () => {
    expect(getElementDefinition('text').label).toBe('Short text')
  })

  it('throws for an unknown type', () => {
    expect(() => getElementDefinition('nonexistent_type')).toThrow()
  })

  it('hasElementDefinition never throws, even for unknown types', () => {
    expect(hasElementDefinition('text')).toBe(true)
    expect(hasElementDefinition('nonexistent_type')).toBe(false)
  })
})

describe('listElements', () => {
  it('filters by category', () => {
    const fields = listElements('fields')
    expect(fields.every((d) => d.category === 'fields')).toBe(true)
    expect(fields.some((d) => d.type === 'text')).toBe(true)
  })

  it('filters by case-insensitive search across label and description', () => {
    const results = listElements(undefined, 'email')
    expect(results.some((d) => d.type === 'email')).toBe(true)
  })

  it('excludes types that only exist as children of another structure', () => {
    const all = listElements()
    expect(all.some((d) => d.type === 'tab')).toBe(false)
    expect(all.some((d) => d.type === 'step')).toBe(false)
  })
})

describe('categories', () => {
  it('declares the three top-level categories', () => {
    expect(categories.map((c) => c.key).sort()).toEqual(['fields', 'static', 'structure'])
  })
})
