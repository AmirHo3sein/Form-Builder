import type { ConfigField, ConfigSection } from '@/types'

/**
 * Shared builders for element config-panel sections. Mirrors Vueform Builder's
 * panel structure: Properties, Options, Data, Decorators, Layout, Validation,
 * Conditions, Attributes.
 */

export const nameField: ConfigField = {
  key: 'name',
  type: 'text',
  label: 'Name',
  info: 'The unique identifier of the field. Data gets submitted under this key.',
}

export const labelField: ConfigField = {
  key: 'label',
  type: 'text',
  label: 'Label',
  info: 'The label of the field.',
}

export const tooltipField: ConfigField = {
  key: 'info',
  type: 'text',
  label: 'Tooltip',
  info: 'Shown as a tooltip next to the label.',
}

export const placeholderField: ConfigField = {
  key: 'placeholder',
  type: 'text',
  label: 'Placeholder',
}

export const descriptionField: ConfigField = {
  key: 'description',
  type: 'textarea',
  label: 'Description',
  info: 'Shown below the field.',
}

export function properties(...extra: ConfigField[]): ConfigSection {
  return {
    key: 'properties',
    label: 'Properties',
    fields: [nameField, labelField, tooltipField, placeholderField, descriptionField, ...extra],
  }
}

export function propertiesNoPlaceholder(...extra: ConfigField[]): ConfigSection {
  return {
    key: 'properties',
    label: 'Properties',
    fields: [nameField, labelField, tooltipField, descriptionField, ...extra],
  }
}

export function data(...extra: ConfigField[]): ConfigSection {
  return {
    key: 'data',
    label: 'Data',
    fields: [
      { key: 'default', type: 'default', label: 'Default value' },
      {
        key: 'submit',
        type: 'toggle',
        label: 'Submit',
        info: 'Whether the value should be included in the submitted data.',
      },
      ...extra,
    ],
  }
}

/** Options-list editor section for select / radio / checkbox style elements */
export function options(label = 'Options', ...extra: ConfigField[]): ConfigSection {
  return {
    key: 'options',
    label,
    fields: [{ key: 'items', type: 'items', label: 'Items' }, ...extra],
  }
}

/**
 * Shared "Select options" panel for select/multiselect/tags: search behavior,
 * create-option, selection behavior, dropdown UI, and empty-state texts.
 * `leading` inserts element-specific fields before the shared ones (e.g.
 * 'Native' for select, 'Max selections' for multiselect).
 */
export function selectOptionsSection(...leading: ConfigField[]): ConfigSection {
  return {
    key: 'options',
    label: 'Select options',
    fields: [
      ...leading,
      { key: 'search', type: 'toggle', label: 'Search', heading: 'Search' },
      {
        key: 'strictSearch', type: 'toggle', label: 'Strict search',
        info: 'Match only options whose label starts with the query (instead of matching anywhere in it).',
        visible: (s) => !!s.search,
      },
      { key: 'trackBy', type: 'text', label: 'Track by key', placeholder: 'value', visible: (s) => !s.native },
      { key: 'searchInputType', type: 'text', label: 'Input type', placeholder: 'search', visible: (s) => !!s.search },
      { key: 'autocomplete', type: 'text', label: 'Autocomplete', placeholder: 'disabled', visible: (s) => !!s.search },
      { key: 'create', type: 'toggle', label: 'Allow new option', heading: 'Create option', visible: (s) => !s.native },
      { key: 'canDeselect', type: 'toggle', label: 'Can deselect', heading: 'Behavior', visible: (s) => !s.native },
      { key: 'canClear', type: 'toggle', label: 'Can clear', visible: (s) => !s.native },
      { key: 'closeOnSelect', type: 'toggle', label: 'Close on select', visible: (s) => !s.native },
      { key: 'displayCaret', type: 'toggle', label: 'Display caret', heading: 'UI', visible: (s) => !s.native },
      { key: 'truncate', type: 'toggle', label: 'Truncate', visible: (s) => !s.native },
      {
        key: 'openDirection', type: 'radiogroup', label: 'Open direction', visible: (s) => !s.native,
        options: [
          { value: '', label: 'Auto' },
          { value: 'top', label: 'Top' },
          { value: 'bottom', label: 'Bottom' },
        ],
      },
      { key: 'optionLimit', type: 'number', label: 'Option limit', min: 0, placeholder: 'no limit' },
      { key: 'noOptionsText', type: 'text', label: 'No options text', heading: 'Texts', placeholder: 'default' },
      { key: 'noResultsText', type: 'text', label: 'No results text', placeholder: 'default', visible: (s) => !!s.search },
    ],
  }
}

/** Shared "Data" section for select/multiselect/tags: List/JSON/Endpoint source, default value, submit. */
export function selectDataSection(): ConfigSection {
  return {
    key: 'data',
    label: 'Data',
    fields: [
      { key: 'dataSource', type: 'dataSource', label: 'Data source' },
      { key: 'default', type: 'default', label: 'Default value' },
      {
        key: 'submit', type: 'toggle', label: 'Submit',
        info: 'Whether the value should be included in the submitted data.',
      },
    ],
  }
}

export function decorators(...extra: ConfigField[]): ConfigSection {
  return {
    key: 'decorators',
    label: 'Decorators',
    fields: [
      { key: 'addons.before', type: 'text', label: 'Prefix', info: 'Content inside the input, before the value.' },
      { key: 'addons.after', type: 'text', label: 'Suffix', info: 'Content inside the input, after the value.' },
      { key: 'before', type: 'text', label: 'Before', info: 'Content rendered above the field.' },
      { key: 'between', type: 'text', label: 'Between', info: 'Content between the label and the field.' },
      { key: 'after', type: 'text', label: 'After', info: 'Content rendered below the field.' },
      ...extra,
    ],
  }
}

export function decoratorsNoAddons(...extra: ConfigField[]): ConfigSection {
  return {
    key: 'decorators',
    label: 'Decorators',
    fields: [
      { key: 'before', type: 'text', label: 'Before' },
      { key: 'between', type: 'text', label: 'Between' },
      { key: 'after', type: 'text', label: 'After' },
      ...extra,
    ],
  }
}

export function layout(...extra: ConfigField[]): ConfigSection {
  return {
    key: 'layout',
    label: 'Layout',
    fields: [
      {
        key: 'size',
        type: 'radiogroup',
        label: 'Size',
        options: [
          { value: '', label: 'Default' },
          { value: 'sm', label: 'Small' },
          { value: 'md', label: 'Medium' },
          { value: 'lg', label: 'Large' },
        ],
      },
      { key: 'columns', type: 'columns', label: 'Columns' },
      {
        key: 'shrink',
        type: 'toggle',
        label: 'Shrink element',
        info: 'Element takes only its natural width instead of stretching to fill its column.',
      },
      {
        key: 'labelPosition',
        type: 'radiogroup',
        label: 'Label position',
        options: [
          { value: '', label: 'Top' },
          { value: 'left', label: 'Left' },
        ],
      },
      ...extra,
    ],
  }
}

export function validation(rules: string[]): ConfigSection {
  const fields: ConfigField[] = []

  // Required is a dedicated on/off toggle (with its own conditions), not a
  // generic rule chip — see RequiredToggleField.
  if (rules.includes('required')) {
    fields.push({ key: '__required__', type: 'requiredToggle', label: 'Required' })
  }

  // min/max are encoded as 'min:N' / 'max:N' inside the rules array; expose
  // them as always-visible dedicated number inputs instead of generic chips.
  if (rules.includes('min')) {
    fields.push({ key: 'rules', type: 'minLength', label: 'Min length' })
  }
  if (rules.includes('max')) {
    fields.push({ key: 'rules', type: 'maxLength', label: 'Max length' })
  }

  // Remaining rules become the "Additional rules" picker. 'required',
  // 'nullable' and 'min'/'max' are handled above (nullable is inferred
  // behavior, not user-facing) — excluded here so they never show up twice.
  const additional = rules.filter((r) => !['required', 'nullable', 'min', 'max'].includes(r))
  fields.push({
    key: 'rules',
    type: 'rules',
    label: 'Additional rules',
    options: additional.map((r) => ({ value: r, label: r })),
  })

  fields.push({ key: 'fieldName', type: 'text', label: 'Field name', info: 'Name used in validation error messages.' })

  return { key: 'validation', label: 'Validation', fields }
}

export function conditions(): ConfigSection {
  return {
    key: 'conditions',
    label: 'Conditions',
    fields: [{ key: 'conditions', type: 'conditions', label: 'Conditions' }],
  }
}

export function attributes(...extra: ConfigField[]): ConfigSection {
  return {
    key: 'attributes',
    label: 'Attributes',
    fields: [
      { key: 'disabled', type: 'toggle', label: 'Disabled' },
      { key: 'readonly', type: 'toggle', label: 'Readonly' },
      { key: 'id', type: 'text', label: 'Id' },
      { key: 'autocomplete', type: 'text', label: 'Autocomplete' },
      { key: 'attrs', type: 'attrs', label: 'Custom attributes' },
      ...extra,
    ],
  }
}

/* Common validation rule sets */
export const TEXT_RULES = [
  'required', 'nullable', 'alpha', 'alpha_dash', 'alpha_num', 'email', 'url',
  'uuid', 'min', 'max', 'between', 'size', 'digits', 'digits_between',
  'regex', 'not_regex', 'in', 'not_in', 'same', 'different', 'string',
]

export const NUMBER_RULES = [
  'required', 'nullable', 'numeric', 'integer', 'min', 'max', 'between',
  'gt', 'gte', 'lt', 'lte', 'digits', 'digits_between', 'in', 'not_in',
  'same', 'different',
]

export const BOOLEAN_RULES = ['required', 'accepted', 'boolean', 'in', 'not_in', 'same', 'different']

export const ARRAY_RULES = ['required', 'nullable', 'array', 'min', 'max', 'between', 'size', 'distinct']

export const DATE_RULES = [
  'required', 'nullable', 'date', 'after', 'after_or_equal', 'before',
  'before_or_equal', 'date_equals', 'date_format',
]

export const FILE_RULES = [
  'required', 'nullable', 'file', 'image', 'max', 'mimes', 'mimetypes', 'dimensions',
]
