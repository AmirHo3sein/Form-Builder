/**
 * Core data model for the form builder.
 *
 * A form is a tree of BuilderElement nodes. Each node carries a Vueform-style
 * `schema` object (label, placeholder, rules, items, conditions, columns, …)
 * plus builder-only metadata (id, type key into the element registry).
 */

export type ElementCategory = 'fields' | 'static' | 'structure'

export interface BuilderElement {
  /** Stable unique id used for selection / drag & drop */
  id: string
  /** Registry key, e.g. 'text', 'select', 'container2' */
  type: string
  /** Field name — unique among siblings, used as the schema key on export */
  name: string
  /** Vueform-compatible element options (label, rules, items, conditions, …) */
  schema: Record<string, unknown>
  /** Child elements for structure types (container, columns, list, steps…) */
  children?: BuilderElement[]
}

export type ConditionOperator =
  | '=='
  | '!='
  | '>'
  | '>='
  | '<'
  | '<='
  | 'in'
  | 'not_in'
  | 'empty'
  | 'not_empty'
  | '^'
  | '$'
  | '*'

export interface Condition {
  field: string
  operator: ConditionOperator
  value?: unknown
}

/** Per-breakpoint column widths (1–12) */
export interface ColumnsConfig {
  default?: { container?: number; label?: number; wrapper?: number }
  sm?: { container?: number; label?: number; wrapper?: number }
  lg?: { container?: number; label?: number; wrapper?: number }
}

export type TriState = 'default' | 'on' | 'off'

export interface FormSettings {
  name: string
  /** Preview width in px, or null for full width */
  width: number | null
  fullWidth: boolean
  nesting: boolean
  endpoint: string
  method: 'get' | 'post' | 'put' | 'patch' | 'delete'
  addUniqueId: boolean
  liveValidation: TriState
  size: 'default' | 'sm' | 'md' | 'lg'
  columns: ColumnsConfig
  forceLabels: TriState
  floatPlaceholders: TriState
  displayErrors: TriState
  displayMessages: TriState
}

/** Editable theme variables applied to the canvas via --vf-* CSS custom properties */
export type ThemeVars = Record<string, string>

export interface ThemePreset {
  label: string
  vars: ThemeVars
}

export type ViewMode = 'editor' | 'preview' | 'code'
export type Device = 'mobile' | 'tablet' | 'desktop'
export type LeftTab = 'elements' | 'tree'
export type RightTab = 'settings' | 'theme' | 'export'

/** The persisted/loadable representation of a form (like Vueform's builderObject) */
export interface BuilderObject {
  settings: FormSettings
  tree: BuilderElement[]
  theme: ThemeVars
}

/* ------------------------------------------------------------------ */
/* Element registry                                                    */
/* ------------------------------------------------------------------ */

/** Field kinds usable inside config panels */
export type ConfigFieldType =
  | 'text'
  | 'number'
  | 'textarea'
  | 'select'
  | 'toggle'
  | 'tristate'
  | 'radiogroup'
  | 'checkbox'
  | 'color'
  | 'items'      // options list editor (for selects/radios/checkbox groups)
  | 'columns'    // 1-12 columns editor with breakpoints
  | 'rules'      // validation rules editor
  | 'conditions' // conditions editor
  | 'attrs'      // free key/value attributes editor
  | 'default'    // default-value editor (type depends on element)
  | 'requiredToggle' // dedicated Required on/off + "Edit conditions" row
  | 'minLength'  // dedicated 'min:N' rule editor (number input)
  | 'maxLength'  // dedicated 'max:N' rule editor (number input)
  | 'dataSource' // List / JSON / Endpoint options source editor (select-family elements)

export interface ConfigField {
  /** Path into element.schema (dot notation allowed) or special: 'name' */
  key: string
  type: ConfigFieldType
  label: string
  info?: string
  placeholder?: string
  options?: { value: string | number | boolean; label: string }[]
  min?: number
  max?: number
  step?: number
  /** Small uppercase subheading rendered above this field, grouping fields within one section (e.g. "SEARCH", "BEHAVIOR"). */
  heading?: string
  /** Only show this config field when fn(schema) is true */
  visible?: (schema: Record<string, unknown>) => boolean
}

export interface ConfigSection {
  key: string
  label: string
  fields: ConfigField[]
}

export interface ElementDefinition {
  /** Registry key */
  type: string
  label: string
  description: string
  category: ElementCategory
  /** Icon identifier rendered in the element list */
  icon: string
  /** Default schema applied when the element is dropped on the canvas */
  defaultSchema: Record<string, unknown>
  /** Base name used to auto-generate unique names (e.g. 'text' -> text_1) */
  baseName: string
  /** Whether this element accepts children */
  container?: boolean
  /** For multi-column containers: number of default child columns */
  defaultChildren?: () => BuilderElement[]
  /** Config panel sections shown in the right panel */
  sections: ConfigSection[]
  /** Validation rules applicable to this element */
  rules?: string[]
  /** Whether the element holds data (appears in exported schema/data model) */
  static?: boolean
}
