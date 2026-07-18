import { describe, expect, it } from 'vitest'
import type { BuilderElement, BuilderObject, FormSettings } from '@/types'
import { defaultThemeVars } from '@/theme/presets'
import {
  buildFormVars,
  generateJson,
  generateVueCode,
  kebabCase,
  themeOverrides,
  treeToSchema,
} from './export'

function settings(overrides: Partial<FormSettings> = {}): FormSettings {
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
    ...overrides,
  }
}

/**
 * `BuilderElement.type` is the registry key; `BuilderElement.schema.type` is
 * the separate Vueform schema type that actually appears in the exported
 * output (real registry defaults always set both, e.g. the 'text' field's
 * defaultSchema is `{ type: 'text', ... }`) — default schema.type to match
 * unless the caller overrides it.
 */
function el(
  type: string,
  name: string,
  schema: Record<string, unknown> = {},
  children?: BuilderElement[],
): BuilderElement {
  const node: BuilderElement = { id: name, type, name, schema: { type, ...schema } }
  if (children) node.children = children
  return node
}

describe('kebabCase', () => {
  it('converts spaces and camelCase to kebab-case', () => {
    expect(kebabCase('Create account')).toBe('create-account')
    expect(kebabCase('myFormName')).toBe('my-form-name')
  })

  it('falls back to "form" for an empty/unusable name', () => {
    expect(kebabCase('')).toBe('form')
    expect(kebabCase('   ')).toBe('form')
  })
})

describe('themeOverrides', () => {
  it('only includes values that differ from the default theme', () => {
    const theme = { ...defaultThemeVars, primary: '#ff0000' }
    const overrides = themeOverrides(theme)
    expect(overrides).toEqual({ primary: '#ff0000' })
  })

  it('is empty when the theme matches the defaults exactly', () => {
    expect(themeOverrides({ ...defaultThemeVars })).toEqual({})
  })
})

describe('treeToSchema — plain fields', () => {
  it('converts a flat list of fields, dropping empty schema values', () => {
    const tree = [el('text', 'first_name', { label: '', placeholder: 'First name', rules: ['required'] })]
    const { schema } = treeToSchema(tree, settings())
    expect(schema.first_name).toEqual({
      type: 'text',
      placeholder: 'First name',
      rules: ['required'],
    })
  })
})

describe('treeToSchema — container', () => {
  it('nests children under an object type when nesting is on', () => {
    const tree = [el('container', 'address', {}, [el('text', 'city', {})])]
    const { schema } = treeToSchema(tree, settings({ nesting: true }))
    expect(schema.address).toEqual({ type: 'object', schema: { city: { type: 'text' } } })
  })

  it('flattens to a group type when the container disables nesting', () => {
    const tree = [el('container', 'address', { nesting: false }, [el('text', 'city', {})])]
    const { schema } = treeToSchema(tree, settings({ nesting: true }))
    expect(schema.address).toEqual({ type: 'group', schema: { city: { type: 'text' } } })
  })

  it('respects the form-level nesting=false default too', () => {
    const tree = [el('container', 'address', {}, [el('text', 'city', {})])]
    const { schema } = treeToSchema(tree, settings({ nesting: false }))
    expect((schema.address as { type: string }).type).toBe('group')
  })
})

describe('treeToSchema — 2/3/4 columns', () => {
  it('emits one group entry per column, keyed by column name', () => {
    const tree = [
      el('container2', 'row', {}, [
        el('container', 'column_1', { columns: { default: { container: 6 } } }, [el('text', 'first_name', {})]),
        el('container', 'column_2', { columns: { default: { container: 6 } } }, [el('text', 'last_name', {})]),
      ]),
    ]
    const { schema } = treeToSchema(tree, settings())
    const row = schema.row as { type: string; schema: Record<string, unknown> }
    expect(row.type).toBe('group')
    expect(Object.keys(row.schema)).toEqual(['column_1', 'column_2'])
    expect(row.schema.column_1).toEqual({
      type: 'group',
      columns: { default: { container: 6 } },
      schema: { first_name: { type: 'text' } },
    })
  })
})

describe('treeToSchema — list', () => {
  it('a single-child plain list exports `element`', () => {
    const tree = [el('list', 'guests', {}, [el('text', 'guest_name', {})])]
    const { schema } = treeToSchema(tree, settings())
    expect(schema.guests).toEqual({ type: 'list', element: { type: 'text' } })
  })

  it('nestedList always exports `object.schema` with every child', () => {
    const tree = [el('nestedList', 'guests', {}, [el('text', 'name', {}), el('text', 'email', {})])]
    const { schema } = treeToSchema(tree, settings())
    expect(schema.guests).toEqual({
      type: 'list',
      object: { schema: { name: { type: 'text' }, email: { type: 'text' } } },
    })
  })

  it('a plain list with MORE THAN ONE child falls back to object mode instead of dropping fields', () => {
    // Regression: a plain (non-nested) list only had room for `element`
    // (a single repeated field); nothing in the builder actually prevents
    // dropping several fields into one, and the export used to silently
    // keep only the first child.
    const tree = [el('list', 'guests', {}, [el('text', 'name', {}), el('text', 'email', {})])]
    const { schema } = treeToSchema(tree, settings())
    expect(schema.guests).toEqual({
      type: 'list',
      object: { schema: { name: { type: 'text' }, email: { type: 'text' } } },
    })
  })
})

describe('treeToSchema — tabs/steps', () => {
  it('lifts tab-pane children to the root schema and records the pane in `tabs`', () => {
    const tree = [
      el('tabs', 'wizard', {}, [
        el('tab', 'tab_1', { label: 'Personal' }, [el('text', 'full_name', {})]),
        el('tab', 'tab_2', { label: 'Contact' }, [el('text', 'email', {})]),
      ]),
    ]
    const { schema, tabs } = treeToSchema(tree, settings())
    expect(schema.full_name).toEqual({ type: 'text' })
    expect(schema.email).toEqual({ type: 'text' })
    expect(schema.wizard).toBeUndefined()
    expect(tabs).toEqual({
      tab_1: { label: 'Personal', elements: ['full_name'] },
      tab_2: { label: 'Contact', elements: ['email'] },
    })
  })

  it('steps behave the same way but populate `steps` instead of `tabs`', () => {
    const tree = [el('steps', 'wizard', {}, [el('step', 'step_1', { label: 'Step 1' }, [el('text', 'x', {})])])]
    const { steps, tabs } = treeToSchema(tree, settings())
    expect(steps).toEqual({ step_1: { label: 'Step 1', elements: ['x'] } })
    expect(tabs).toBeUndefined()
  })

  it('carries pane-level conditions through to the tabs/steps entry', () => {
    const tree = [
      el('tabs', 'wizard', {}, [
        el('tab', 'tab_1', { label: 'A', conditions: [['country', '==', 'US']] }, [el('text', 'x', {})]),
      ]),
    ]
    const { tabs } = treeToSchema(tree, settings())
    expect(tabs!.tab_1).toEqual({
      label: 'A',
      elements: ['x'],
      conditions: [['country', '==', 'US']],
    })
  })

  it('a tabs/steps element nested inside a pane is flattened rather than left as a dangling reference', () => {
    // Regression: a nested tabs/steps child's own name used to appear in the
    // parent pane's `elements` list even though that name was never written
    // to the root schema (nested tabs lift their own panes' fields instead).
    const tree = [
      el('tabs', 'outer', {}, [
        el('tab', 'tab_1', { label: 'Outer tab' }, [
          el('tabs', 'inner', {}, [el('tab', 'inner_tab', { label: 'Inner' }, [el('text', 'deep_field', {})])]),
        ]),
      ]),
    ]
    const { schema, tabs } = treeToSchema(tree, settings())
    expect(schema.inner).toBeUndefined()
    expect(schema.deep_field).toEqual({ type: 'text' })
    expect((tabs!.tab_1 as { elements: string[] }).elements).toEqual(['deep_field'])
    expect(tabs!.inner_tab).toEqual({ label: 'Inner', elements: ['deep_field'] })
  })
})

describe('buildFormVars', () => {
  it('uses endpoint=false when no endpoint is configured', () => {
    expect(buildFormVars(settings()).endpoint).toBe(false)
  })

  it('maps liveValidation to validateOn', () => {
    expect(buildFormVars(settings({ liveValidation: 'on' })).validateOn).toBe('change|step')
    expect(buildFormVars(settings({ liveValidation: 'off' })).validateOn).toBe('submit')
    expect(buildFormVars(settings({ liveValidation: 'default' })).validateOn).toBeUndefined()
  })

  it('omits size when default, includes it otherwise', () => {
    expect(buildFormVars(settings()).size).toBeUndefined()
    expect(buildFormVars(settings({ size: 'lg' })).size).toBe('lg')
  })

  it('builds addClass from a kebab-cased form name', () => {
    expect(buildFormVars(settings({ name: 'Create account' })).addClass).toBe('vf-create-account')
  })
})

describe('generateJson', () => {
  it('produces a JSON document with form/schema/theme keys', () => {
    const obj: BuilderObject = { settings: settings(), theme: { ...defaultThemeVars }, tree: [el('text', 'name', {})] }
    const parsed = JSON.parse(generateJson(obj))
    expect(parsed.schema.name).toEqual({ type: 'text' })
    expect(parsed.form.addClass).toBe('vf-my-form')
    expect(parsed.theme).toEqual({})
  })
})

describe('generateVueCode — safety against user-controlled text', () => {
  it('escapes </script> in schema content so the SFC boundary cannot be broken', () => {
    const obj: BuilderObject = {
      settings: settings(),
      theme: { ...defaultThemeVars },
      tree: [el('static', 'html', { type: 'static', content: '<b>hi</b></script><script>alert(1)</script>' })],
    }
    const code = generateVueCode(obj)
    const scriptBody = code.split('<script setup>')[1]!.split('</script>')[0]!
    expect(scriptBody).not.toContain('</script>')
    // The runtime string value is unaffected — only the raw text is broken up.
    expect(scriptBody.replace(/\\\//g, '/')).toContain('</script><script>alert(1)</script>')
  })

  it('neutralizes "-->" in the form name so it cannot close the leading comment early', () => {
    const obj: BuilderObject = {
      settings: settings({ name: 'Signup --> Step 2' }),
      theme: { ...defaultThemeVars },
      tree: [],
    }
    const code = generateVueCode(obj)
    const header = code.split('<template>')[0]!
    // Exactly one real comment terminator (the one we generate ourselves).
    expect(header.match(/-->/g)?.length).toBe(1)
  })

  it('strips brace/style-closing characters out of free-text theme values', () => {
    const obj: BuilderObject = {
      settings: settings(),
      theme: { ...defaultThemeVars, gutter: '1rem}</style><script>alert(1)</script>' },
      tree: [],
    }
    const code = generateVueCode(obj)
    expect(code).not.toContain('</style><script>')
  })

  it('includes tabs/steps bindings only when present', () => {
    const withTabs: BuilderObject = {
      settings: settings(),
      theme: { ...defaultThemeVars },
      tree: [el('tabs', 'wizard', {}, [el('tab', 'tab_1', { label: 'A' }, [el('text', 'x', {})])])],
    }
    const code = generateVueCode(withTabs)
    expect(code).toContain(':tabs="tabs"')
    expect(code).not.toContain(':steps="steps"')

    const withoutTabs: BuilderObject = { settings: settings(), theme: { ...defaultThemeVars }, tree: [] }
    expect(generateVueCode(withoutTabs)).not.toContain(':tabs=')
  })
})
