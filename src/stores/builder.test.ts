import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useBuilderStore } from './builder'

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

describe('addElement / insertElement', () => {
  it('adds an element to the root and selects it', () => {
    const store = useBuilderStore()
    const el = store.addElement('text')
    expect(store.tree).toHaveLength(1)
    expect(store.tree[0]!.id).toBe(el.id)
    expect(store.selectedId).toBe(el.id)
  })

  it('generates a unique name for each added element of the same type', () => {
    const store = useBuilderStore()
    const a = store.addElement('text')
    const b = store.addElement('text')
    expect(a.name).toBe('text')
    expect(b.name).toBe('text_1')
  })

  it('adds a container element with its default children (e.g. 2-column layout)', () => {
    const store = useBuilderStore()
    const row = store.addElement('container2')
    expect(row.children).toHaveLength(2)
  })

  it('inserts inside a specific parent container', () => {
    const store = useBuilderStore()
    const container = store.addElement('container')
    const child = store.addElement('text', container.id)
    expect(store.find(container.id)?.element.children).toHaveLength(1)
    expect(store.find(container.id)?.element.children?.[0]!.id).toBe(child.id)
  })
})

describe('moveElement', () => {
  it('reorders elements within the same list', () => {
    const store = useBuilderStore()
    const a = store.addElement('text')
    const b = store.addElement('text')
    const c = store.addElement('text')
    // Move the first element (a) to the end.
    store.moveElement(a.id, null, 3)
    expect(store.tree.map((e) => e.id)).toEqual([b.id, c.id, a.id])
  })

  it('moves an element into a different container', () => {
    const store = useBuilderStore()
    const container = store.addElement('container')
    const loose = store.addElement('text')
    store.moveElement(loose.id, container.id, 0)
    expect(store.tree.map((e) => e.id)).toEqual([container.id])
    expect(store.find(container.id)?.element.children?.map((e) => e.id)).toEqual([loose.id])
  })

  it('refuses to move a container into its own subtree', () => {
    const store = useBuilderStore()
    const outer = store.addElement('container')
    const inner = store.addElement('text', outer.id)
    store.moveElement(outer.id, inner.id, 0) // inner isn't even a container, but this must not corrupt the tree
    // Tree should be unchanged: outer still at root with inner as its only child.
    expect(store.tree.map((e) => e.id)).toEqual([outer.id])
    expect(store.find(outer.id)?.element.children?.map((e) => e.id)).toEqual([inner.id])
  })
})

describe('removeElement', () => {
  it('removes the element and clears selection if it was selected', () => {
    const store = useBuilderStore()
    const el = store.addElement('text')
    store.removeElement(el.id)
    expect(store.tree).toHaveLength(0)
    expect(store.selectedId).toBeNull()
  })
})

describe('duplicateElement', () => {
  it('places the copy immediately after the original with a unique name', () => {
    const store = useBuilderStore()
    const a = store.addElement('text')
    store.duplicateElement(a.id)
    expect(store.tree.map((e) => e.name)).toEqual(['text', 'text_1'])
  })

  it('assigns distinct names to duplicated children that shared ambiguous base names', () => {
    // Regression: naming the copy's nodes against the tree's names (which
    // still only contains ONE 'text'/'text_1' pair, since the copy hasn't
    // been inserted yet) let two sibling children of the same duplicated
    // container both resolve to the same next-available name.
    const store = useBuilderStore()
    const container = store.addElement('container')
    store.addElement('text', container.id) // -> 'text'
    store.addElement('text', container.id) // -> 'text_1'

    store.duplicateElement(container.id)

    const containers = store.tree.filter((e) => e.type === 'container')
    expect(containers).toHaveLength(2)
    const copyNames = containers[1]!.children!.map((c) => c.name)
    expect(copyNames).toHaveLength(2)
    expect(new Set(copyNames).size).toBe(2) // the two children must NOT share a name
    expect(copyNames).not.toContain('text')
    expect(copyNames).not.toContain('text_1')
  })

  it('regenerates ids so the copy is fully independent of the original', () => {
    const store = useBuilderStore()
    const a = store.addElement('text')
    store.duplicateElement(a.id)
    const [orig, copy] = store.tree
    expect(copy!.id).not.toBe(orig!.id)
  })
})

describe('renameElement', () => {
  it('sanitizes invalid characters and enforces uniqueness', () => {
    const store = useBuilderStore()
    const a = store.addElement('text')
    const b = store.addElement('text') // 'text_1'
    store.renameElement(b.id, 'My Field!')
    expect(store.find(b.id)?.element.name).toBe('My_Field_')
    // Renaming to a name that's already taken gets disambiguated.
    store.renameElement(a.id, 'My_Field_')
    expect(store.find(a.id)?.element.name).toBe('My_Field__1')
  })

  it('rewrites references to the old name in other elements\' conditions', () => {
    // Regression: renaming a field used to leave every other element's
    // `conditions` pointing at the now-stale old name, permanently hiding
    // (or un-hiding) whatever depended on it.
    const store = useBuilderStore()
    const target = store.addElement('text') // name: 'text'
    const dependent = store.addElement('text') // name: 'text_1'
    store.updateSchema(dependent.id, { conditions: [[target.name, 'not_empty']] })

    store.renameElement(target.id, 'renamed_field')

    const conditions = store.find(dependent.id)?.element.schema.conditions as unknown[]
    expect(conditions).toEqual([['renamed_field', 'not_empty']])
  })

  it('does not touch conditions when the name is unchanged', () => {
    const store = useBuilderStore()
    const target = store.addElement('text')
    const dependent = store.addElement('text')
    store.updateSchema(dependent.id, { conditions: [[target.name, 'not_empty']] })
    store.renameElement(target.id, target.name)
    expect(store.find(dependent.id)?.element.schema.conditions).toEqual([[target.name, 'not_empty']])
  })
})

describe('updateSchema', () => {
  it('sets a schema key', () => {
    const store = useBuilderStore()
    const el = store.addElement('text')
    store.updateSchema(el.id, { label: 'Full name' })
    expect(store.find(el.id)?.element.schema.label).toBe('Full name')
  })

  it('deletes a schema key when the patch value is undefined', () => {
    const store = useBuilderStore()
    const el = store.addElement('text')
    store.updateSchema(el.id, { label: 'Full name' })
    store.updateSchema(el.id, { label: undefined })
    expect(store.find(el.id)?.element.schema).not.toHaveProperty('label')
  })
})

describe('undo / redo', () => {
  it('undo reverts the last commit and redo re-applies it', () => {
    const store = useBuilderStore()
    store.addElement('text')
    store.addElement('text')
    expect(store.tree).toHaveLength(2)

    store.undo()
    expect(store.tree).toHaveLength(1)

    store.redo()
    expect(store.tree).toHaveLength(2)
  })

  it('canUndo/canRedo reflect the current position in history', () => {
    // The app always calls loadPersisted() on mount (see App.vue), which
    // seeds history with the initial empty-tree snapshot — without that,
    // a brand new store's first action has no prior state to undo to.
    const store = useBuilderStore()
    store.loadPersisted()
    expect(store.canUndo).toBe(false)
    store.addElement('text')
    expect(store.canUndo).toBe(true)
    expect(store.canRedo).toBe(false)
    store.undo()
    expect(store.canRedo).toBe(true)
  })

  it('a new action after undo discards the redo branch', () => {
    const store = useBuilderStore()
    const a = store.addElement('text')
    store.addElement('text')
    store.undo() // back to just `a`
    store.addElement('number') // new branch
    expect(store.canRedo).toBe(false)
    expect(store.tree.map((e) => e.type)).toEqual(['text', 'number'])
    expect(store.tree[0]!.id).toBe(a.id)
  })

  it('the undo position survives a persist/reload cycle', () => {
    // Regression: persist() used to save the full history array but never
    // the current historyIndex, so loadPersisted() always resumed at the
    // newest entry — reloading mid-undo silently discarded the redo branch
    // (or worse, jumped the visible tree forward to a state that didn't
    // match what was actually on screen before the reload).
    const store = useBuilderStore()
    store.addElement('text')
    store.addElement('text')
    store.addElement('text')
    expect(store.tree).toHaveLength(3)

    store.undo() // now at 2 elements, with one redo step available
    expect(store.tree).toHaveLength(2)

    // Simulate a fresh page load: new Pinia instance, load from localStorage.
    setActivePinia(createPinia())
    const reloaded = useBuilderStore()
    reloaded.loadPersisted()

    expect(reloaded.tree).toHaveLength(2) // resumed exactly where we left off
    expect(reloaded.canRedo).toBe(true)

    reloaded.redo()
    expect(reloaded.tree).toHaveLength(3) // the redo branch was not lost
  })
})

describe('clearForm', () => {
  it('empties the tree and clears selection', () => {
    const store = useBuilderStore()
    store.addElement('text')
    store.clearForm()
    expect(store.tree).toHaveLength(0)
    expect(store.selectedId).toBeNull()
  })
})

describe('allNames / allElements', () => {
  it('lists every element name and element across the whole tree, including nested ones', () => {
    const store = useBuilderStore()
    const container = store.addElement('container')
    store.addElement('text', container.id)
    expect(store.allNames).toEqual(['container', 'text'])
    expect(store.allElements.map((e) => e.name)).toEqual(['container', 'text'])
  })
})
