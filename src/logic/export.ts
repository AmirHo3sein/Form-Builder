/**
 * Export logic: BuilderElement tree → Vueform schema / JSON / Vue SFC code.
 */
import type { BuilderElement, BuilderObject, FormSettings } from '@/types'
import { defaultThemeVars } from '@/theme/presets'

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Builder-only empties: undefined, null, '', empty arrays, empty objects */
function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return true
  if (Array.isArray(v)) return v.length === 0
  if (isPlainObject(v)) return Object.keys(v).length === 0
  return false
}

/** Deep-clean a schema object: drop empty values, recurse into plain objects */
function cleanSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(schema)) {
    let v: unknown = value
    if (isPlainObject(v)) v = cleanSchema(v)
    if (!isEmptyValue(v)) out[key] = v
  }
  return out
}

export function kebabCase(name: string): string {
  return (
    name
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'form'
  )
}

/** Theme vars that differ from the default theme */
export function themeOverrides(theme: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(theme)) {
    if (defaultThemeVars[key] !== value) out[key] = value
  }
  return out
}

/** Pretty JSON with simple identifier keys unquoted (JSON5-ish) */
function toJs(value: unknown): string {
  const json = JSON.stringify(value, null, 2).replace(
    /^(\s*)"([A-Za-z_$][A-Za-z0-9_$]*)":/gm,
    '$1$2:',
  )
  // User-supplied strings (labels, HTML content...) may contain "</script>",
  // which would close the SFC's <script> block early regardless of being
  // inside a JS string literal. Breaking up the tag keeps the string's
  // runtime value identical while keeping the generated file parseable.
  return json.replace(/<\/(script)/gi, '<\\/$1')
}

/** Neutralize "-->" so user text can't be embedded to close an HTML comment early. */
function sanitizeForComment(s: string): string {
  return String(s).replace(/-->/g, '-- >')
}

/* ------------------------------------------------------------------ */
/* Tree → schema                                                       */
/* ------------------------------------------------------------------ */

export interface ExportResult {
  schema: Record<string, unknown>
  tabs?: Record<string, unknown>
  steps?: Record<string, unknown>
}

/**
 * Convert the builder tree into a Vueform schema object plus optional
 * top-level `tabs` / `steps` maps. Tab/step children are lifted to the
 * root schema level, referenced by name from the tab/step entries.
 */
export function treeToSchema(tree: BuilderElement[], settings: FormSettings): ExportResult {
  const schema: Record<string, unknown> = {}
  const tabs: Record<string, unknown> = {}
  const steps: Record<string, unknown> = {}

  function convertElement(el: BuilderElement): Record<string, unknown> {
    const out = cleanSchema(el.schema)

    switch (el.type) {
      case 'container': {
        const nested = el.schema.nesting !== false && settings.nesting
        delete out.nesting
        out.type = nested ? 'object' : 'group'
        out.schema = convertChildren(el.children ?? [])
        break
      }
      case 'container2':
      case 'container3':
      case 'container4': {
        out.type = 'group'
        const cols: Record<string, unknown> = {}
        for (const col of el.children ?? []) {
          const colOut = cleanSchema(col.schema)
          delete colOut.nesting
          colOut.type = 'group'
          colOut.schema = convertChildren(col.children ?? [])
          cols[col.name] = colOut
        }
        out.schema = cols
        break
      }
      case 'list':
      case 'nestedList': {
        out.type = 'list'
        const kids = el.children ?? []
        if (el.type === 'nestedList' || el.schema.object === true || kids.length > 1) {
          // A plain list only has room for a single repeated `element`; if
          // the builder holds more than one child (nothing stops a user
          // dropping several fields in), fall back to object mode so every
          // field survives export instead of silently dropping the rest.
          out.object = { schema: convertChildren(kids) }
        } else if (kids.length > 0) {
          out.element = convertElement(kids[0])
        }
        break
      }
      default:
        break
    }
    return out
  }

  function convertChildren(elements: BuilderElement[]): Record<string, unknown> {
    const target: Record<string, unknown> = {}
    convertInto(elements, target)
    return target
  }

  /**
   * Names a pane's `elements` list should reference. Tabs/steps wrappers have
   * no schema entry of their own (their panes go into the shared tabs/steps
   * bucket instead), so a nested tabs/steps child is flattened: its panes'
   * fields are pulled in directly rather than left dangling on a name that
   * was never written to the root schema.
   */
  function paneElementNames(children: BuilderElement[]): string[] {
    const names: string[] = []
    for (const child of children) {
      if (child.type === 'tabs' || child.type === 'steps') {
        for (const grandPane of child.children ?? []) {
          names.push(...paneElementNames(grandPane.children ?? []))
        }
      } else {
        names.push(child.name)
      }
    }
    return names
  }

  function convertInto(elements: BuilderElement[], target: Record<string, unknown>) {
    for (const el of elements) {
      if (el.type === 'tabs' || el.type === 'steps') {
        const bucket = el.type === 'tabs' ? tabs : steps
        for (const pane of el.children ?? []) {
          const entry: Record<string, unknown> = {
            label: (typeof pane.schema.label === 'string' && pane.schema.label) || pane.name,
            elements: paneElementNames(pane.children ?? []),
          }
          if (isPlainObject(pane.schema.buttons)) {
            const buttons = cleanSchema(pane.schema.buttons)
            if (!isEmptyValue(buttons)) entry.buttons = buttons
          }
          if (!isEmptyValue(pane.schema.conditions)) entry.conditions = pane.schema.conditions
          bucket[pane.name] = entry
          // Lift tab/step children to the root schema level
          convertInto(pane.children ?? [], schema)
        }
        continue
      }
      target[el.name] = convertElement(el)
    }
  }

  convertInto(tree, schema)

  const result: ExportResult = { schema }
  if (Object.keys(tabs).length > 0) result.tabs = tabs
  if (Object.keys(steps).length > 0) result.steps = steps
  return result
}

/* ------------------------------------------------------------------ */
/* Form-level props                                                    */
/* ------------------------------------------------------------------ */

/** Build the <Vueform> props object from the form settings */
export function buildFormVars(settings: FormSettings): Record<string, unknown> {
  const props: Record<string, unknown> = {
    endpoint: settings.endpoint || false,
    method: settings.method,
  }
  if (settings.liveValidation === 'on') props.validateOn = 'change|step'
  else if (settings.liveValidation === 'off') props.validateOn = 'submit'
  if (settings.size !== 'default') props.size = settings.size

  const tristates = ['displayErrors', 'displayMessages', 'forceLabels', 'floatPlaceholders'] as const
  for (const key of tristates) {
    const v = settings[key]
    if (v !== 'default') props[key] = v === 'on'
  }

  const columns = cleanSchema(settings.columns as unknown as Record<string, unknown>)
  if (!isEmptyValue(columns)) props.columns = columns

  props.addClass = 'vf-' + kebabCase(settings.name)
  return props
}

/* ------------------------------------------------------------------ */
/* Generators                                                          */
/* ------------------------------------------------------------------ */

/** Pretty JSON export: { form, schema, tabs?, steps?, theme } */
export function generateJson(obj: BuilderObject): string {
  const { schema, tabs, steps } = treeToSchema(obj.tree, obj.settings)
  const out: Record<string, unknown> = {
    form: buildFormVars(obj.settings),
    schema,
  }
  if (tabs) out.tabs = tabs
  if (steps) out.steps = steps
  out.theme = themeOverrides(obj.theme)
  return JSON.stringify(out, null, 2)
}

/** Complete Vue SFC using <Vueform> (requires @vueform/vueform) */
export function generateVueCode(obj: BuilderObject): string {
  const { schema, tabs, steps } = treeToSchema(obj.tree, obj.settings)
  const props = buildFormVars(obj.settings)
  const theme = themeOverrides(obj.theme)

  const bindings = [':schema="schema"']
  if (tabs) bindings.push(':tabs="tabs"')
  if (steps) bindings.push(':steps="steps"')
  bindings.push('v-bind="formProps"')

  const script: string[] = []
  script.push(`const schema = ${toJs(schema)}`)
  if (tabs) script.push(`const tabs = ${toJs(tabs)}`)
  if (steps) script.push(`const steps = ${toJs(steps)}`)
  script.push(`const formProps = ${toJs(props)}`)

  let style = ''
  const themeKeys = Object.keys(theme)
  if (themeKeys.length > 0) {
    // Theme values are free text (ThemePanel uses plain text inputs for
    // non-color vars) — strip characters that could break out of the
    // declaration or close the <style> block early.
    const safe = (v: string) => v.replace(/[{}]/g, '').replace(/<\/style/gi, '')
    const lines = themeKeys.map((key) => `  --vf-${key}: ${safe(theme[key])};`)
    style = `\n<style>\n:root {\n${lines.join('\n')}\n}\n</style>\n`
  }

  return `<!--
  ${sanitizeForComment(obj.settings.name || 'Form')} — generated with Formable Builder.

  This component requires Vueform (MIT):
    npm install @vueform/vueform

  Follow the installation guide at https://vueform.com/docs/installation
  (app.use(Vueform, vueformConfig) registers the <Vueform> component globally).
-->
<template>
  <Vueform ${bindings.join(' ')} />
</template>

<script setup>
${script.join('\n\n')}
</script>
${style}`
}
