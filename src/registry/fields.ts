import type { ConfigField, ElementDefinition } from '@/types'
import {
  properties, propertiesNoPlaceholder, data, options, decorators,
  decoratorsNoAddons, layout, validation, conditions, attributes,
  selectOptionsSection, selectDataSection,
  TEXT_RULES, NUMBER_RULES, BOOLEAN_RULES, ARRAY_RULES, DATE_RULES, FILE_RULES,
} from './helpers'

const d = (partial: Omit<ElementDefinition, 'category'>): ElementDefinition => ({
  category: 'fields',
  ...partial,
})

const textLike = (
  type: string, label: string, description: string, icon: string,
  extraSchema: Record<string, unknown> = {},
  rules: string[] = TEXT_RULES,
): ElementDefinition =>
  d({
    type, label, description, icon,
    baseName: type,
    defaultSchema: { type: 'text', inputType: type === 'text' ? 'text' : type, label: '', placeholder: '', ...extraSchema },
    sections: [properties(), data(), decorators(), layout(), validation(rules), conditions(), attributes()],
    rules,
  })

const defaultItems = ['Option 1', 'Option 2', 'Option 3']

const groupOptions = (
  type: string, label: string, description: string, icon: string,
  baseType: string, view?: string,
): ElementDefinition =>
  d({
    type, label, description, icon,
    baseName: type.replace(/Blocks|Tabs/, '').toLowerCase(),
    defaultSchema: {
      type: baseType,
      label: '',
      items: [...defaultItems],
      ...(view ? { view } : {}),
    },
    sections: [
      propertiesNoPlaceholder(), options(), data(), decoratorsNoAddons(),
      layout(), validation(ARRAY_RULES), conditions(), attributes(),
    ],
    rules: ARRAY_RULES,
  })

const buttonDef = (
  type: string, label: string, icon: string, schema: Record<string, unknown>,
): ElementDefinition =>
  d({
    type, label, icon,
    description: 'Button with custom action',
    baseName: type.includes('Button') ? 'button' : type,
    static: true,
    defaultSchema: { type: 'button', buttonLabel: label, ...schema },
    sections: [
      {
        key: 'properties',
        label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'buttonLabel', type: 'text', label: 'Button label' },
          {
            key: 'buttonType', type: 'radiogroup', label: 'Type',
            options: [
              { value: 'button', label: 'Button' },
              { value: 'anchor', label: 'Anchor' },
            ],
          },
          { key: 'href', type: 'text', label: 'Href', visible: (s) => s.buttonType === 'anchor' },
          { key: 'target', type: 'text', label: 'Target', visible: (s) => s.buttonType === 'anchor' },
          { key: 'submits', type: 'toggle', label: 'Submits form' },
          { key: 'resets', type: 'toggle', label: 'Resets form' },
          { key: 'full', type: 'toggle', label: 'Full width' },
        ],
      },
      decoratorsNoAddons(), layout(), conditions(),
      {
        key: 'attributes',
        label: 'Attributes',
        fields: [
          { key: 'disabled', type: 'toggle', label: 'Disabled' },
          { key: 'id', type: 'text', label: 'Id' },
        ],
      },
    ],
  })

const dateExtras: ConfigField[] = [
  { key: 'displayFormat', type: 'text', label: 'Display format', placeholder: 'e.g. MMM D, YYYY' },
  { key: 'min', type: 'text', label: 'Min date', placeholder: 'YYYY-MM-DD' },
  { key: 'max', type: 'text', label: 'Max date', placeholder: 'YYYY-MM-DD' },
]

const sliderExtras: ConfigField[] = [
  { key: 'min', type: 'number', label: 'Min' },
  { key: 'max', type: 'number', label: 'Max' },
  { key: 'step', type: 'number', label: 'Step' },
  {
    key: 'tooltips', type: 'radiogroup', label: 'Tooltips',
    options: [
      { value: 'always', label: 'Always' },
      { value: 'drag', label: 'On drag' },
      { value: 'focus', label: 'On focus' },
    ],
  },
]

const fileExtras: ConfigField[] = [
  { key: 'accept', type: 'text', label: 'Accept', placeholder: 'e.g. image/*,.pdf' },
  { key: 'drop', type: 'toggle', label: 'Drag and drop' },
  { key: 'clickable', type: 'toggle', label: 'Clickable' },
]

export const fieldElements: ElementDefinition[] = [
  textLike('text', 'Short text', 'Single line input', 'text'),
  d({
    type: 'number', label: 'Number', description: 'Input field that only allows numbers', icon: 'number',
    baseName: 'number',
    defaultSchema: { type: 'text', inputType: 'number', rules: ['nullable', 'numeric'], label: '', placeholder: '' },
    sections: [properties(), data(), decorators(), layout(), validation(NUMBER_RULES), conditions(), attributes()],
    rules: NUMBER_RULES,
  }),
  d({
    type: 'email', label: 'Email', description: 'Input field that expects an email', icon: 'email',
    baseName: 'email',
    defaultSchema: { type: 'text', inputType: 'email', rules: ['nullable', 'email'], label: '', placeholder: '' },
    sections: [properties(), data(), decorators(), layout(), validation(TEXT_RULES), conditions(), attributes()],
    rules: TEXT_RULES,
  }),
  d({
    type: 'phone', label: 'Phone', description: 'Phone number with country selector', icon: 'phone',
    baseName: 'phone',
    defaultSchema: { type: 'phone', label: '', placeholder: '' },
    sections: [properties(), data(), decorators(), layout(), validation(TEXT_RULES), conditions(), attributes()],
    rules: TEXT_RULES,
  }),
  d({
    type: 'password', label: 'Password', description: 'Input field that hides characters', icon: 'password',
    baseName: 'password',
    defaultSchema: { type: 'text', inputType: 'password', label: '', placeholder: '' },
    sections: [properties(), data(), decorators(), layout(), validation(TEXT_RULES), conditions(), attributes()],
    rules: TEXT_RULES,
  }),
  d({
    type: 'url', label: 'URL', description: 'Input field that expects an URL', icon: 'url',
    baseName: 'url',
    defaultSchema: { type: 'text', inputType: 'url', rules: ['nullable', 'url'], label: '', placeholder: '' },
    sections: [properties(), data(), decorators(), layout(), validation(TEXT_RULES), conditions(), attributes()],
    rules: TEXT_RULES,
  }),
  d({
    type: 'location', label: 'Location', description: 'Google places location input', icon: 'location',
    baseName: 'location',
    defaultSchema: { type: 'location', label: '', placeholder: '' },
    sections: [properties(), data(), decorators(), layout(), validation(TEXT_RULES), conditions(), attributes()],
    rules: TEXT_RULES,
  }),
  d({
    type: 'textarea', label: 'Long text', description: 'Multi-line input', icon: 'textarea',
    baseName: 'textarea',
    defaultSchema: { type: 'textarea', label: '', placeholder: '', rows: 3 },
    sections: [
      properties({ key: 'rows', type: 'number', label: 'Rows', min: 1 }, { key: 'autogrow', type: 'toggle', label: 'Autogrow' }),
      data(), decorators(), layout(), validation(TEXT_RULES), conditions(), attributes(),
    ],
    rules: TEXT_RULES,
  }),
  d({
    type: 'editor', label: 'Text editor', description: 'Text editor that allows formatting', icon: 'editor',
    baseName: 'editor',
    defaultSchema: { type: 'editor', label: '' },
    sections: [propertiesNoPlaceholder(), data(), decoratorsNoAddons(), layout(), validation(TEXT_RULES), conditions(), attributes()],
    rules: TEXT_RULES,
  }),
  d({
    type: 'signature', label: 'Signature', description: 'Draw, type or upload signature', icon: 'signature',
    baseName: 'signature',
    defaultSchema: { type: 'signature', label: '' },
    sections: [propertiesNoPlaceholder(), data(), decoratorsNoAddons(), layout(), validation(['required', 'nullable']), conditions(), attributes()],
    rules: ['required', 'nullable'],
  }),
  d({
    type: 'checkbox', label: 'Checkbox', description: 'Plain checkbox input', icon: 'checkbox',
    baseName: 'checkbox',
    defaultSchema: { type: 'checkbox', text: 'Checkbox' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'label', type: 'text', label: 'Label' },
          { key: 'text', type: 'text', label: 'Text' },
          { key: 'info', type: 'text', label: 'Tooltip' },
          { key: 'description', type: 'textarea', label: 'Description' },
        ],
      },
      data(
        { key: 'trueValue', type: 'text', label: 'True value' },
        { key: 'falseValue', type: 'text', label: 'False value' },
      ),
      decoratorsNoAddons(), layout(), validation(BOOLEAN_RULES), conditions(), attributes(),
    ],
    rules: BOOLEAN_RULES,
  }),
  groupOptions('checkboxgroup', 'Checkbox group', 'Plain checkbox options', 'checkboxgroup', 'checkboxgroup'),
  groupOptions('checkboxBlocks', 'Checkbox blocks', 'Checkbox options as blocks', 'checkboxBlocks', 'checkboxgroup', 'blocks'),
  groupOptions('checkboxTabs', 'Checkbox tabs', 'Checkbox options masked as tabs', 'checkboxTabs', 'checkboxgroup', 'tabs'),
  d({
    type: 'radio', label: 'Radio', description: 'Plain radio input', icon: 'radio',
    baseName: 'radio',
    defaultSchema: { type: 'radio', text: 'Radio' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'label', type: 'text', label: 'Label' },
          { key: 'text', type: 'text', label: 'Text' },
          { key: 'info', type: 'text', label: 'Tooltip' },
          { key: 'description', type: 'textarea', label: 'Description' },
        ],
      },
      data({ key: 'radioValue', type: 'text', label: 'Value' }),
      decoratorsNoAddons(), layout(), validation(BOOLEAN_RULES), conditions(), attributes(),
    ],
    rules: BOOLEAN_RULES,
  }),
  groupOptions('radiogroup', 'Radio group', 'Plain radio options', 'radiogroup', 'radiogroup'),
  groupOptions('radioBlocks', 'Radio blocks', 'Radio options as blocks', 'radioBlocks', 'radiogroup', 'blocks'),
  groupOptions('radioTabs', 'Radio tabs', 'Radio options masked as tabs', 'radioTabs', 'radiogroup', 'tabs'),
  d({
    type: 'toggle', label: 'Toggle', description: 'Toggle / switch button', icon: 'toggle',
    baseName: 'toggle',
    defaultSchema: { type: 'toggle', text: 'Toggle' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'label', type: 'text', label: 'Label' },
          { key: 'text', type: 'text', label: 'Text' },
          { key: 'info', type: 'text', label: 'Tooltip' },
          { key: 'description', type: 'textarea', label: 'Description' },
        ],
      },
      data(
        { key: 'trueValue', type: 'text', label: 'True value' },
        { key: 'falseValue', type: 'text', label: 'False value' },
        { key: 'labels.on', type: 'text', label: 'On label' },
        { key: 'labels.off', type: 'text', label: 'Off label' },
      ),
      decoratorsNoAddons(), layout(), validation(BOOLEAN_RULES), conditions(), attributes(),
    ],
    rules: BOOLEAN_RULES,
  }),
  d({
    type: 'select', label: 'Select', description: 'Select input', icon: 'select',
    baseName: 'select',
    defaultSchema: { type: 'select', label: '', placeholder: '', search: false, native: false, items: [...defaultItems] },
    sections: [
      properties(),
      selectOptionsSection({ key: 'native', type: 'toggle', label: 'Native', info: 'Use the browser’s native select input.' }),
      selectDataSection(),
      decoratorsNoAddons(), layout(), validation(TEXT_RULES), conditions(), attributes(),
    ],
    rules: TEXT_RULES,
  }),
  d({
    type: 'multiselect', label: 'Multiselect', description: 'Select multiple options', icon: 'multiselect',
    baseName: 'multiselect',
    defaultSchema: { type: 'multiselect', label: '', placeholder: '', search: false, items: [...defaultItems], closeOnSelect: false },
    sections: [
      properties(),
      selectOptionsSection({ key: 'max', type: 'number', label: 'Max selections', min: -1 }),
      selectDataSection(),
      decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(), attributes(),
    ],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'tags', label: 'Tags', description: 'Select tags or add new ones', icon: 'tags',
    baseName: 'tags',
    defaultSchema: { type: 'tags', label: '', placeholder: '', search: true, create: false, items: [...defaultItems] },
    sections: [
      properties(),
      {
        key: 'options', label: 'Select options',
        // Tags is a chip-input, not a dropdown-with-caret — only the
        // fields that actually apply to that UI are offered here (no
        // canDeselect/displayCaret/openDirection/truncate, which the
        // shared selectOptionsSection() offers for select/multiselect).
        fields: [
          { key: 'search', type: 'toggle', label: 'Search', heading: 'Search' },
          {
            key: 'strictSearch', type: 'toggle', label: 'Strict search',
            info: 'Match only options whose label starts with the query (instead of matching anywhere in it).',
            visible: (s) => !!s.search,
          },
          { key: 'create', type: 'toggle', label: 'Allow new option', heading: 'Create option' },
          { key: 'optionLimit', type: 'number', label: 'Option limit', min: 0, placeholder: 'no limit', heading: 'UI' },
          { key: 'noOptionsText', type: 'text', label: 'No options text', heading: 'Texts', placeholder: 'default' },
          { key: 'noResultsText', type: 'text', label: 'No results text', placeholder: 'default', visible: (s) => !!s.search },
        ],
      },
      selectDataSection(),
      decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(), attributes(),
    ],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'date', label: 'Date', description: 'Datepicker input', icon: 'date',
    baseName: 'date',
    defaultSchema: { type: 'date', label: '', placeholder: '' },
    sections: [properties(...dateExtras), data(), decorators(), layout(), validation(DATE_RULES), conditions(), attributes()],
    rules: DATE_RULES,
  }),
  d({
    type: 'datetime', label: 'Datetime', description: 'Date and time picker input', icon: 'datetime',
    baseName: 'datetime',
    defaultSchema: { type: 'date', time: true, label: '', placeholder: '' },
    sections: [properties(...dateExtras), data(), decorators(), layout(), validation(DATE_RULES), conditions(), attributes()],
    rules: DATE_RULES,
  }),
  d({
    type: 'time', label: 'Time', description: 'Time picker input', icon: 'time',
    baseName: 'time',
    defaultSchema: { type: 'date', time: true, date: false, label: '', placeholder: '' },
    sections: [
      properties({ key: 'seconds', type: 'toggle', label: 'Seconds' }, { key: 'hour24', type: 'toggle', label: '24h format' }),
      data(), decorators(), layout(), validation(DATE_RULES), conditions(), attributes(),
    ],
    rules: DATE_RULES,
  }),
  d({
    type: 'dates', label: 'Multiple dates', description: 'Date picker that allows multiple dates', icon: 'dates',
    baseName: 'dates',
    defaultSchema: { type: 'dates', label: '', placeholder: '' },
    sections: [properties(...dateExtras), data(), decorators(), layout(), validation(ARRAY_RULES), conditions(), attributes()],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'dateRange', label: 'Date range', description: 'Date picker that allows date range', icon: 'dateRange',
    baseName: 'date_range',
    defaultSchema: { type: 'dates', mode: 'range', label: '', placeholder: '' },
    sections: [properties(...dateExtras), data(), decorators(), layout(), validation(ARRAY_RULES), conditions(), attributes()],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'slider', label: 'Slider', description: 'Horizontal slider', icon: 'slider',
    baseName: 'slider',
    defaultSchema: { type: 'slider', label: '', min: 0, max: 100, step: 1, default: 30 },
    sections: [propertiesNoPlaceholder(...sliderExtras), data(), decoratorsNoAddons(), layout(), validation(NUMBER_RULES), conditions(), attributes()],
    rules: NUMBER_RULES,
  }),
  d({
    type: 'rangeSlider', label: 'Range slider', description: 'Horizontal slider with range', icon: 'rangeSlider',
    baseName: 'range_slider',
    defaultSchema: { type: 'slider', label: '', min: 0, max: 100, step: 1, default: [30, 70] },
    sections: [propertiesNoPlaceholder(...sliderExtras), data(), decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(), attributes()],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'verticalSlider', label: 'Vertical slider', description: 'Vertical slider', icon: 'verticalSlider',
    baseName: 'vertical_slider',
    defaultSchema: { type: 'slider', orientation: 'vertical', height: '160px', label: '', min: 0, max: 100, step: 1, default: 30 },
    sections: [propertiesNoPlaceholder(...sliderExtras), data(), decoratorsNoAddons(), layout(), validation(NUMBER_RULES), conditions(), attributes()],
    rules: NUMBER_RULES,
  }),
  d({
    type: 'file', label: 'File upload', description: 'File upload input', icon: 'file',
    baseName: 'file',
    defaultSchema: { type: 'file', label: '' },
    sections: [propertiesNoPlaceholder(...fileExtras), data(), decoratorsNoAddons(), layout(), validation(FILE_RULES), conditions(), attributes()],
    rules: FILE_RULES,
  }),
  d({
    type: 'multifile', label: 'Multi-file upload', description: 'Multi-file upload input', icon: 'multifile',
    baseName: 'multifile',
    defaultSchema: { type: 'multifile', label: '' },
    sections: [
      propertiesNoPlaceholder(...fileExtras, { key: 'controls.sort', type: 'toggle', label: 'Sortable' }),
      data(), decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(), attributes(),
    ],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'image', label: 'Image upload', description: 'File upload with image only', icon: 'image',
    baseName: 'image',
    defaultSchema: { type: 'file', view: 'image', accept: 'image/*', label: '' },
    sections: [propertiesNoPlaceholder(...fileExtras), data(), decoratorsNoAddons(), layout(), validation(FILE_RULES), conditions(), attributes()],
    rules: FILE_RULES,
  }),
  d({
    type: 'multiImage', label: 'Multi-image upload', description: 'Multi-file upload with images only', icon: 'multiImage',
    baseName: 'multi_image',
    defaultSchema: { type: 'multifile', view: 'image', accept: 'image/*', label: '' },
    sections: [propertiesNoPlaceholder(...fileExtras), data(), decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(), attributes()],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'gallery', label: 'Gallery', description: 'Multi-image upload with gallery view', icon: 'gallery',
    baseName: 'gallery',
    defaultSchema: { type: 'multifile', view: 'gallery', accept: 'image/*', label: '' },
    sections: [propertiesNoPlaceholder(...fileExtras), data(), decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(), attributes()],
    rules: ARRAY_RULES,
  }),
  d({
    type: 'captcha', label: 'Captcha', description: 'Prevents submission by robots', icon: 'captcha',
    baseName: 'captcha',
    static: true,
    defaultSchema: { type: 'captcha' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'label', type: 'text', label: 'Label' },
          { key: 'description', type: 'textarea', label: 'Description' },
        ],
      },
      decoratorsNoAddons(), layout(), conditions(),
    ],
  }),
  d({
    type: 'hidden', label: 'Hidden input', description: 'Single line input without appearance', icon: 'hidden',
    baseName: 'hidden',
    defaultSchema: { type: 'hidden' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [{ key: 'name', type: 'text', label: 'Name' }],
      },
      data(),
      {
        key: 'attributes', label: 'Attributes',
        fields: [{ key: 'id', type: 'text', label: 'Id' }, { key: 'attrs', type: 'attrs', label: 'Custom attributes' }],
      },
    ],
  }),
  buttonDef('submit', 'Submit', 'submit', { submits: true, buttonLabel: 'Submit' }),
  buttonDef('reset', 'Reset', 'reset', { resets: true, buttonLabel: 'Reset', secondary: true }),
  buttonDef('primaryButton', 'Primary button', 'primaryButton', { buttonLabel: 'Button' }),
  buttonDef('secondaryButton', 'Secondary button', 'secondaryButton', { buttonLabel: 'Button', secondary: true }),
  buttonDef('dangerButton', 'Danger button', 'dangerButton', { buttonLabel: 'Button', danger: true }),
]
