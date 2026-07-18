import type { ConfigField, ConfigSection, ElementDefinition } from '@/types'
import {
  propertiesNoPlaceholder, data, layout, validation, conditions, attributes,
  ARRAY_RULES,
} from './helpers'

/**
 * Extra elements: matrix-style grids of inputs.
 *
 * Model: `schema.rows` (string[] — one input row per entry), `schema.cols`
 * (string[] — one column per entry, normalized like `items`) and
 * `schema.inputType` ('radio' | 'checkbox' | 'text') controlling the cell input.
 */

const defaultCols = ['Option 1', 'Option 2', 'Option 3']
const defaultRows = ['Row 1', 'Row 2']

function matrixOptions(withInputType: boolean): ConfigSection {
  const fields: ConfigField[] = []
  if (withInputType) {
    fields.push({
      key: 'inputType',
      type: 'radiogroup',
      label: 'Input type',
      info: 'The type of input rendered in each cell of the matrix.',
      options: [
        { value: 'radio', label: 'Radio' },
        { value: 'checkbox', label: 'Checkbox' },
        { value: 'text', label: 'Text' },
      ],
    })
  }
  fields.push(
    { key: 'rows', type: 'items', label: 'Rows', info: 'Each row of the matrix.' },
    { key: 'cols', type: 'items', label: 'Columns', info: 'Each column of the matrix.' },
  )
  return { key: 'matrixOptions', label: 'Matrix options', fields }
}

export const extraElements: ElementDefinition[] = [
  {
    type: 'matrix',
    label: 'Matrix',
    description: 'A matrix of input fields',
    category: 'fields',
    icon: 'matrix',
    baseName: 'matrix',
    defaultSchema: {
      type: 'matrix',
      inputType: 'radio',
      cols: [...defaultCols],
      rows: [...defaultRows],
    },
    sections: [
      propertiesNoPlaceholder(),
      matrixOptions(true),
      data(),
      layout(),
      validation(ARRAY_RULES),
      conditions(),
      attributes(),
    ],
    rules: ARRAY_RULES,
  },
  {
    type: 'table',
    label: 'Matrix table',
    description: 'Spreadsheet-like table of text inputs',
    category: 'fields',
    icon: 'table',
    baseName: 'table',
    defaultSchema: {
      type: 'matrix',
      inputType: 'text',
      cols: [...defaultCols],
      rows: [...defaultRows],
    },
    sections: [
      propertiesNoPlaceholder(),
      matrixOptions(false),
      data(),
      layout(),
      validation(ARRAY_RULES),
      conditions(),
      attributes(),
    ],
    rules: ARRAY_RULES,
  },
]
