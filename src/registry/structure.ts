import { nanoid } from 'nanoid'
import type { BuilderElement, ConfigField, ConfigSection, ElementDefinition } from '@/types'
import { decoratorsNoAddons, layout, conditions, ARRAY_RULES, validation } from './helpers'

const st = (partial: Omit<ElementDefinition, 'category'>): ElementDefinition => ({
  category: 'structure',
  ...partial,
})

const namePropsSection = (extra: ConfigField[] = []): ConfigSection => ({
  key: 'properties',
  label: 'Properties',
  fields: [
    { key: 'name', type: 'text', label: 'Name' },
    { key: 'label', type: 'text', label: 'Label' },
    { key: 'description', type: 'textarea', label: 'Description' },
    ...extra,
  ],
})

function makeColumn(cols: number): BuilderElement {
  return {
    id: nanoid(8),
    type: 'container',
    name: `column_${nanoid(4)}`,
    schema: { type: 'group', columns: { default: { container: cols } } },
    children: [],
  }
}

const columnsContainer = (n: 2 | 3 | 4): ElementDefinition =>
  st({
    type: `container${n}`,
    label: `${n} columns`,
    description: `Container with ${n} columns`,
    icon: `container${n}`,
    baseName: 'container',
    container: true,
    defaultChildren: () => Array.from({ length: n }, () => makeColumn(12 / n)),
    defaultSchema: { type: 'group' },
    sections: [namePropsSection(), decoratorsNoAddons(), layout(), conditions()],
  })

export const structureElements: ElementDefinition[] = [
  st({
    type: 'container', label: 'Container', description: 'A container to group elements', icon: 'container',
    baseName: 'container',
    container: true,
    defaultSchema: { type: 'group' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'label', type: 'text', label: 'Label' },
          { key: 'description', type: 'textarea', label: 'Description' },
          {
            key: 'nesting', type: 'toggle', label: 'Nesting',
            info: 'When enabled, data of child elements is nested under the container name (object). Otherwise children are flat (group).',
          },
        ],
      },
      decoratorsNoAddons(), layout(), conditions(),
    ],
  }),
  columnsContainer(2),
  columnsContainer(3),
  columnsContainer(4),
  st({
    type: 'list', label: 'List', description: 'Repeatable single element', icon: 'list',
    baseName: 'list',
    container: true,
    defaultSchema: { type: 'list', label: '', addText: '+ Add item' },
    sections: [
      namePropsSection([
        { key: 'addText', type: 'text', label: 'Add label' },
        { key: 'min', type: 'number', label: 'Min items', min: -1 },
        { key: 'max', type: 'number', label: 'Max items', min: -1 },
        { key: 'sort', type: 'toggle', label: 'Sortable' },
      ]),
      decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(),
    ],
    rules: ARRAY_RULES,
  }),
  st({
    type: 'nestedList', label: 'Nested list', description: 'Repeatable elements within an object', icon: 'nestedList',
    baseName: 'nested_list',
    container: true,
    defaultSchema: { type: 'list', object: true, label: '', addText: '+ Add item' },
    sections: [
      namePropsSection([
        { key: 'addText', type: 'text', label: 'Add label' },
        { key: 'min', type: 'number', label: 'Min items', min: -1 },
        { key: 'max', type: 'number', label: 'Max items', min: -1 },
        { key: 'sort', type: 'toggle', label: 'Sortable' },
      ]),
      decoratorsNoAddons(), layout(), validation(ARRAY_RULES), conditions(),
    ],
    rules: ARRAY_RULES,
  }),
  st({
    type: 'tabs', label: 'Tabs', description: 'Break the form into tabs', icon: 'tabs',
    baseName: 'tabs',
    container: true,
    defaultChildren: () => [
      { id: nanoid(8), type: 'tab', name: 'tab_1', schema: { label: 'Tab 1' }, children: [] },
      { id: nanoid(8), type: 'tab', name: 'tab_2', schema: { label: 'Tab 2' }, children: [] },
    ],
    defaultSchema: { type: 'tabs' },
    // No Conditions section: the exported Vueform schema has no slot to
    // attach a condition to "the whole tabs system" — only individual
    // panes (below) can be conditionally shown/hidden.
    sections: [
      { key: 'properties', label: 'Properties', fields: [{ key: 'name', type: 'text', label: 'Name' }] },
    ],
  }),
  st({
    type: 'tab', label: 'Tab', description: 'A single tab', icon: 'tab',
    baseName: 'tab',
    container: true,
    defaultSchema: { label: 'Tab' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'label', type: 'text', label: 'Label' },
        ],
      },
      conditions(),
    ],
  }),
  st({
    type: 'steps', label: 'Steps', description: 'Break the form into steps', icon: 'steps',
    baseName: 'steps',
    container: true,
    defaultChildren: () => [
      { id: nanoid(8), type: 'step', name: 'step_1', schema: { label: 'Step 1' }, children: [] },
      { id: nanoid(8), type: 'step', name: 'step_2', schema: { label: 'Step 2' }, children: [] },
    ],
    defaultSchema: { type: 'steps' },
    // See the 'tabs' element above: no schema slot exists for a condition on
    // the wrapper itself, only on individual steps.
    sections: [
      { key: 'properties', label: 'Properties', fields: [{ key: 'name', type: 'text', label: 'Name' }] },
    ],
  }),
  st({
    type: 'step', label: 'Step', description: 'A single form step', icon: 'step',
    baseName: 'step',
    container: true,
    defaultSchema: { label: 'Step' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'label', type: 'text', label: 'Label' },
          { key: 'buttons.previous', type: 'text', label: 'Previous button label' },
          { key: 'buttons.next', type: 'text', label: 'Next button label' },
        ],
      },
      conditions(),
    ],
  }),
]
