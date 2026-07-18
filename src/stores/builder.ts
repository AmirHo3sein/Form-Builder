import { defineStore } from 'pinia'
import { nanoid } from 'nanoid'
import type {
  BuilderElement,
  BuilderObject,
  FormSettings,
  ThemeVars,
} from '@/types'
import { getElementDefinition } from '@/registry'
import { defaultThemeVars } from '@/theme/presets'
import { renameConditionField } from '@/logic/conditions'

const STORAGE_KEY = 'vue-builder'
const HISTORY_KEY = 'vue-builder-history'
const MAX_HISTORY = 100

export function defaultSettings(): FormSettings {
  return {
    name: 'MyForm',
    width: 432,
    fullWidth: false,
    nesting: true,
    endpoint: '',
    method: 'post',
    addUniqueId: false,
    liveValidation: 'default',
    size: 'default',
    columns: {},
    forceLabels: 'default',
    floatPlaceholders: 'default',
    displayErrors: 'default',
    displayMessages: 'default',
  }
}

interface TreeLocation {
  parent: BuilderElement | null
  list: BuilderElement[]
  index: number
  element: BuilderElement
}

function findIn(
  list: BuilderElement[],
  id: string,
  parent: BuilderElement | null = null,
): TreeLocation | null {
  for (let i = 0; i < list.length; i++) {
    const el = list[i]
    if (el.id === id) return { parent, list, index: i, element: el }
    if (el.children) {
      const found = findIn(el.children, id, el)
      if (found) return found
    }
  }
  return null
}

function walk(list: BuilderElement[], fn: (el: BuilderElement) => void) {
  for (const el of list) {
    fn(el)
    if (el.children) walk(el.children, fn)
  }
}

function regenerateIds(el: BuilderElement) {
  el.id = nanoid(8)
  el.children?.forEach(regenerateIds)
}

export const useBuilderStore = defineStore('builder', {
  state: () => ({
    tree: [] as BuilderElement[],
    settings: defaultSettings(),
    theme: { ...defaultThemeVars } as ThemeVars,
    selectedId: null as string | null,
    /** JSON snapshots for undo/redo */
    history: [] as string[],
    historyIndex: -1,
    suppressHistory: false,
  }),

  getters: {
    selected(state): BuilderElement | null {
      if (!state.selectedId) return null
      return findIn(state.tree, state.selectedId)?.element ?? null
    },
    canUndo: (state) => state.historyIndex > 0,
    canRedo: (state) => state.historyIndex < state.history.length - 1,
    /** All element names in the tree (for unique name generation & conditions) */
    allNames(state): string[] {
      const names: string[] = []
      walk(state.tree, (el) => names.push(el.name))
      return names
    },
    allElements(state): BuilderElement[] {
      const els: BuilderElement[] = []
      walk(state.tree, (el) => els.push(el))
      return els
    },
    isEmpty: (state) => state.tree.length === 0,
  },

  actions: {
    /* ---------------- tree operations ---------------- */

    find(id: string) {
      return findIn(this.tree, id)
    },

    uniqueName(base: string): string {
      const names = new Set(this.allNames)
      if (!names.has(base)) return base
      let i = 1
      while (names.has(`${base}_${i}`)) i++
      return `${base}_${i}`
    },

    createElement(type: string): BuilderElement {
      const def = getElementDefinition(type)
      const el: BuilderElement = {
        id: nanoid(8),
        type,
        name: this.uniqueName(def.baseName),
        schema: JSON.parse(JSON.stringify(def.defaultSchema)),
      }
      if (def.container) {
        el.children = def.defaultChildren ? def.defaultChildren() : []
      }
      return el
    },

    /** Insert a new element of `type`; returns the created element */
    addElement(type: string, parentId: string | null = null, index?: number) {
      const el = this.createElement(type)
      this.insertElement(el, parentId, index)
      return el
    },

    insertElement(
      el: BuilderElement,
      parentId: string | null = null,
      index?: number,
    ) {
      const list = parentId
        ? (findIn(this.tree, parentId)?.element.children ?? this.tree)
        : this.tree
      list.splice(index ?? list.length, 0, el)
      this.selectedId = el.id
      this.commit()
    },

    moveElement(id: string, parentId: string | null, index: number) {
      const loc = findIn(this.tree, id)
      if (!loc) return
      // Prevent dropping an element into its own subtree
      if (parentId) {
        let cursor = findIn(this.tree, parentId)
        while (cursor) {
          if (cursor.element.id === id) return
          cursor = cursor.parent ? findIn(this.tree, cursor.parent.id) : null
        }
      }
      const targetList = parentId
        ? findIn(this.tree, parentId)?.element.children
        : this.tree
      if (!targetList) return
      loc.list.splice(loc.index, 1)
      let insertAt = index
      if (loc.list === targetList && loc.index < index) insertAt--
      targetList.splice(insertAt, 0, loc.element)
      this.commit()
    },

    removeElement(id: string) {
      const loc = findIn(this.tree, id)
      if (!loc) return
      loc.list.splice(loc.index, 1)
      if (this.selectedId === id) this.selectedId = null
      this.commit()
    },

    duplicateElement(id: string) {
      const loc = findIn(this.tree, id)
      if (!loc) return
      const copy: BuilderElement = JSON.parse(JSON.stringify(loc.element))
      regenerateIds(copy)
      // Track names assigned within this copy too, so siblings sharing a base
      // name (e.g. 'text' and 'text_1') don't collide with each other.
      const used = new Set(this.allNames)
      walk([copy], (el) => {
        const base = el.name.replace(/_\d+$/, '')
        let name = base
        if (used.has(name)) {
          let i = 1
          while (used.has(`${base}_${i}`)) i++
          name = `${base}_${i}`
        }
        used.add(name)
        el.name = name
      })
      loc.list.splice(loc.index + 1, 0, copy)
      this.selectedId = copy.id
      this.commit()
    },

    renameElement(id: string, name: string) {
      const loc = findIn(this.tree, id)
      if (!loc) return
      const clean = name.trim().replace(/[^a-zA-Z0-9_]/g, '_')
      if (!clean) return
      const oldName = loc.element.name
      const newName = clean === oldName ? clean : this.uniqueName(clean)
      loc.element.name = newName
      if (newName !== oldName) {
        walk(this.tree, (el) => {
          if (el.id === loc.element.id) return
          if (!Array.isArray(el.schema.conditions) || el.schema.conditions.length === 0) return
          el.schema.conditions = renameConditionField(el.schema.conditions, oldName, newName)
        })
      }
      this.commit()
    },

    updateSchema(id: string, patch: Record<string, unknown>) {
      const loc = findIn(this.tree, id)
      if (!loc) return
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined) {
          delete loc.element.schema[key]
        } else {
          loc.element.schema[key] = value
        }
      }
      this.commit()
    },

    clearForm() {
      this.tree = []
      this.selectedId = null
      this.commit()
    },

    /* ---------------- history ---------------- */

    snapshot(): string {
      return JSON.stringify({
        tree: this.tree,
        settings: this.settings,
        theme: this.theme,
      })
    },

    commit() {
      if (this.suppressHistory) return
      // Drop any redo states
      this.history = this.history.slice(0, this.historyIndex + 1)
      this.history.push(this.snapshot())
      if (this.history.length > MAX_HISTORY) this.history.shift()
      this.historyIndex = this.history.length - 1
      this.persist()
    },

    restore(json: string) {
      const data = JSON.parse(json) as BuilderObject & { tree: BuilderElement[] }
      this.suppressHistory = true
      this.tree = data.tree ?? []
      this.settings = { ...defaultSettings(), ...data.settings }
      this.theme = { ...defaultThemeVars, ...data.theme }
      if (this.selectedId && !findIn(this.tree, this.selectedId)) {
        this.selectedId = null
      }
      this.suppressHistory = false
    },

    undo() {
      if (!this.canUndo) return
      this.historyIndex--
      this.restore(this.history[this.historyIndex])
      this.persist()
    },

    redo() {
      if (!this.canRedo) return
      this.historyIndex++
      this.restore(this.history[this.historyIndex])
      this.persist()
    },

    /* ---------------- persistence ---------------- */

    persist() {
      try {
        localStorage.setItem(STORAGE_KEY, this.snapshot())
        const trimmed = this.history.slice(-30)
        const dropped = this.history.length - trimmed.length
        localStorage.setItem(
          HISTORY_KEY,
          JSON.stringify({ history: trimmed, index: this.historyIndex - dropped }),
        )
      } catch {
        /* storage full — ignore */
      }
    },

    loadPersisted() {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        try {
          this.restore(saved)
        } catch {
          /* corrupted — start fresh */
        }
      }
      const raw = localStorage.getItem(HISTORY_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) {
            // legacy format: bare history array, no persisted index
            this.history = parsed
            this.historyIndex = this.history.length - 1
          } else {
            this.history = Array.isArray(parsed.history) ? parsed.history : []
            const idx = typeof parsed.index === 'number' ? parsed.index : this.history.length - 1
            this.historyIndex = Math.min(Math.max(idx, 0), this.history.length - 1)
          }
        } catch {
          this.history = []
          this.historyIndex = -1
        }
      }
      if (this.history.length === 0) {
        this.history = [this.snapshot()]
        this.historyIndex = 0
      }
    },

    loadBuilderObject(obj: BuilderObject) {
      this.restore(JSON.stringify(obj))
      this.commit()
    },

    updateSettings(patch: Partial<FormSettings>) {
      Object.assign(this.settings, patch)
      this.commit()
    },

    updateTheme(patch: ThemeVars) {
      Object.assign(this.theme, patch)
      this.commit()
    },

    resetTheme() {
      this.theme = { ...defaultThemeVars }
      this.commit()
    },
  },
})
