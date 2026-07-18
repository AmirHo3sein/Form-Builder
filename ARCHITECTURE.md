# Architecture Contracts

Open-source Vue 3 form builder (Vueform Builder clone). Vite + TS + Pinia + Tailwind v4.
Builder chrome is ALWAYS dark (Tailwind `chrome-*` colors, accent `accent-*`). The form
canvas is a white card (or dark when preview-dark toggled) styled via `--vf-*` CSS vars.

## Existing foundation (READ THESE FIRST — do not modify)

- `src/types/index.ts` — all shared types (BuilderElement, ElementDefinition, ConfigSection/Field, FormSettings, ThemeVars, ViewMode…)
- `src/stores/builder.ts` — Pinia store: `tree`, `settings`, `theme`, `selectedId`, getters (`selected`, `allElements`, `allNames`, `canUndo/canRedo`, `isEmpty`), actions (`addElement(type, parentId?, index?)`, `insertElement`, `moveElement(id, parentId|null, index)`, `removeElement`, `duplicateElement`, `renameElement`, `updateSchema(id, patch)`, `updateSettings`, `updateTheme`, `resetTheme`, `undo`, `redo`, `clearForm`, `loadPersisted`, `loadBuilderObject`, `snapshot`)
- `src/stores/ui.ts` — `view` ('editor'|'preview'|'code'), `device` ('mobile'|'tablet'|'desktop'), `leftTab` ('elements'|'tree'), `rightTab` ('settings'|'theme'|'export'), `leftOpen`, `rightOpen`, `previewDark`, `search`, `collapsedSections`, `toggleSection(key)`
- `src/registry/index.ts` — `getElementDefinition(type)`, `listElements(category?, search?)`, `categories`, `allElementDefinitions`
- `src/registry/{helpers,fields,static,structure}.ts` — element definitions
- `src/theme/presets.ts` — `defaultThemeVars`, `themePresets`, `themeToCssVars(theme)`

## File ownership & conventions (each workflow agent owns a disjoint set)

### Icons
- `src/components/icons/ElementIcon.vue` — props `{ icon: string }`. Renders a small inline
  SVG (or 1–3 letter glyph fallback) for every icon key used in the registry (= element type
  names: text, number, email, phone, password, url, location, textarea, editor, signature,
  checkbox, checkboxgroup, checkboxBlocks, checkboxTabs, radio, radiogroup, radioBlocks,
  radioTabs, toggle, select, multiselect, tags, date, datetime, time, dates, dateRange,
  slider, rangeSlider, verticalSlider, file, multifile, image, multiImage, gallery, captcha,
  hidden, submit, reset, primaryButton, secondaryButton, dangerButton, h1…h4, p, quote, img,
  link, divider, html, container, container2, container3, container4, list, nestedList,
  tabs, tab, steps, step). 24x24 viewBox, `currentColor`.

### Shell
- `src/App.vue` — grid layout: TopBar (48px) / LeftPanel (300px, collapsible) / CanvasArea (1fr) / RightPanel (320px, collapsible). Calls `builder.loadPersisted()` on mount. Global keyboard: Cmd/Ctrl+Z undo, Shift+Cmd/Ctrl+Z redo, Delete removes selected element (only when not typing in an input), Esc deselects.
- `src/main.ts` — createApp + Pinia + style.css.
- `src/components/shell/TopBar.vue` — brand mark "FormKit^H^H no — **Formable**" (text logo: green square logo + "Formable BUILDER"), Load template dropdown (uses `src/logic/templates.ts` `templates: {label, builderObject}[]` + `builder.loadBuilderObject`), spacer, GitHub link placeholder, Reset (clearForm with confirm), left/right panel toggles live in canvas toolbar not here.
- `src/components/shell/LeftPanel.vue` — tab bar (Elements | Tree from ui.leftTab), search input (ui.search), then ElementList or TreeView.
- `src/components/shell/ElementList.vue` — category filter chips (Fields/Static/Structure/All) + grouped list from `listElements`. Each row: icon box, label, description. Draggable (`draggable=true`, `dragstart` sets `event.dataTransfer.setData('application/x-new-element', type)` and `effectAllowed='copy'`). Double-click appends element to form root (`builder.addElement(type)`).
- `src/components/shell/TreeView.vue` + `TreeNode.vue` — recursive tree of `builder.tree`: icon, name, type label; click selects (`builder.selectedId = el.id`); shows children indented; per-node duplicate/delete buttons on hover; supports dropping (same DnD protocol as canvas, see below).

### Canvas
- `src/components/canvas/CanvasArea.vue` — center column. Contains:
  - Left floating vertical toolbar: view buttons (editor ✏ / preview 👁 / code </>), divider, device buttons (mobile/tablet/desktop from ui.device), divider, preview-dark toggle, divider, left-panel collapse toggle + trash (clearForm).
  - Right floating vertical toolbar: undo/redo (disabled states), right-panel collapse toggle.
  - The form "card": centered, white (or `#1f2937` when ui.previewDark), width = device width map {mobile: settings.width||432, tablet: 640, desktop: 960} px (fullWidth → 100%), rounded-lg, shadow. Style attribute = `themeToCssVars(builder.theme)` + form-level vars.
  - view==='editor' → FormRenderer with builder chrome; view==='preview' → live form (FormRenderer live mode + submit handling showing validation errors + data model panel below showing JSON of current data); view==='code' → `<pre>` with highlighted output of `generateVueCode(...)` from logic/export.
  - Empty state when `builder.isEmpty`: dashed drop target "Drag elements here".
- `src/components/canvas/FormRenderer.vue` — props `{ elements: BuilderElement[], live: boolean, data: Record<string,unknown>, errors: Record<string,string[]> }`. Renders a 12-col CSS grid (`grid grid-cols-12 gap-x-[16px]`); each child wrapped in ElementWrapper with `grid-column: span N` from `element.schema.columns` (`{default:{container}}`, use device-appropriate breakpoint: ui.device mobile→default, tablet→sm||default, desktop→lg||sm||default). In live mode, elements hidden by conditions (via `logic/conditions.ts evaluateConditions`) are not rendered.
- `src/components/canvas/ElementWrapper.vue` — editor-mode chrome around each element: hover outline, selected outline (2px accent), name tag (top-left chip on select/hover), action buttons on select (duplicate, delete), click→select (stopPropagation). Drag: `draggable`, dragstart sets `application/x-move-element` = element id. Dragover computes drop position (before/after/inside for containers) and shows a green indicator line; drop calls `builder.moveElement` or (for new-element payload) `builder.addElement(type, parentId, index)`. In live mode renders the bare element (no chrome, pointer events enabled).
- `src/components/canvas/previews/…` — ONE Vue file per element type, FILENAME = type, e.g. `text.vue`, `checkboxgroup.vue`, `container2.vue`. Resolved via `import.meta.glob('./previews/*.vue')` in FormRenderer; missing type → `fallback.vue`. Contract, props:
  `{ element: BuilderElement, live: boolean, value?: unknown, errors?: string[] }`,
  emits `update:value`. Render REAL form controls styled with `--vf-*` vars (label — respecting settings.forceLabels/floatPlaceholders, description, addons, the input itself, error message in red when errors non-empty). In editor mode inputs are `pointer-events-none` + `tabindex=-1` (wrapper handles clicks), but still show placeholder/default/items realistically. Containers (container/container2/3/4/list/nestedList/tabs/steps/tab/step) render children via recursive FormRenderer (import it — circular import is OK with `defineAsyncComponent` or direct since Vue handles it; use `FormRenderer` imported lazily via `defineAsyncComponent(() => import('../FormRenderer.vue'))`).
  List/nestedList in live mode: manage array value, add/remove rows using its child template. Tabs/steps: tab bar / step header + prev/next in live mode.

### Config (right panel)
- `src/components/shell/RightPanel.vue` — when `builder.selected` → header (element type label + deselect ✕) + ElementConfig; else tab bar (Settings | Theme | Export from ui.rightTab) + respective panel.
- `src/components/config/ElementConfig.vue` — renders `def.sections` as collapsible sections (ui.collapsedSections keyed `${el.type}.${section.key}`); each field dispatched by `field.type` to a field component; reads value from `element.schema[field.key]` (dot-path aware; special key `name` → element.name via `builder.renameElement`), writes via `builder.updateSchema(id, {[key]: value})` (dot-path set — provide util `setPath/getPath` in `src/logic/paths.ts`, owned here). Respect `field.visible?.(schema)`.
- `src/components/config/fields/` — one file per ConfigFieldType: `TextField.vue`, `NumberField.vue`, `TextareaField.vue`, `SelectField.vue`, `ToggleField.vue`, `TristateField.vue` (Default/On/Off segmented), `RadiogroupField.vue` (segmented buttons), `CheckboxField.vue`, `ColorField.vue` (color swatch + hex input), `ItemsField.vue` (sortable option rows, add/remove, value:label editing), `ColumnsField.vue` (Default/Tablet/Desktop tabs + 1-12 width picker for container/label/wrapper), `RulesField.vue` (multiselect of allowed rules + param inputs for min:/max:/between: style rules), `ConditionsField.vue` (rows: field select from `builder.allElements` names, operator select, value input; AND semantics), `AttrsField.vue` (key/value rows), `DefaultField.vue` (renders text/number/toggle input based on element type). All: props `{ field: ConfigField, value: unknown, schema: Record<string,unknown> }`, emit `update:value`. Dark-chrome styling, compact (label left / control right, or stacked).
- `src/components/config/FormSettingsPanel.vue` — form-level: Properties (name, preview width + Full toggle, nesting), Submission (endpoint, method select, addUniqueId), Validation (liveValidation tristate), Layout (size segmented, columns ColumnsField, forceLabels/floatPlaceholders/displayErrors/displayMessages tristates). Writes `builder.updateSettings`.
- `src/components/config/ThemePanel.vue` — preset select (themePresets, applying = resetTheme + updateTheme(preset.vars)), then collapsible groups: Colors (primary, primary-darker, color-on-primary, danger, danger-lighter, success, success-lighter, gray-50…900 — ColorField grid), Fonts (font-size, font-size-small, line-height, letter-spacing), Sizes & Spaces (gutter, min-height-input, py-input, px-input, py-btn, px-btn), Borders (border-width-input, border-width-btn, radius-input, radius-btn, radius-checkbox, radius-tag, ring-width, ring-color), Inputs (bg-input, color-input, border-color-input, color-placeholder, color-muted, bg-disabled, bg-passive, bg-selected), Controls (checkbox-size, toggle-width, toggle-height, slider-height, slider-handle-size). Each var row: label + appropriate editor (ColorField for colors, text input for sizes). Reset button.
- `src/components/config/ExportPanel.vue` — output format toggle (Vue component | JSON), `<pre>` code preview (scrollable), Copy button, Download button (Blob download `.vue`/`.json`), plus "Save JSON" (download builderObject) and "Import JSON" (file input → `builder.loadBuilderObject`).

### Logic
- `src/logic/paths.ts` — `getPath(obj, 'a.b')`, `setPath(obj, 'a.b', v)` (v===undefined deletes; cleans up empty parents).
- `src/logic/conditions.ts` — `evaluateConditions(conditions: unknown, data: Record<string, unknown>): boolean` supporting Vueform syntax: `[field, value]`, `[field, [..anyOf]]`, `[field, op, value]` with ops `== != > >= < <= in not_in empty not_empty ^ $ * between`, OR-groups (array of condition-arrays nested one deeper). Missing fields → condition fails.
- `src/logic/validation.ts` — `validateValue(value, rules, ctx): string[]` where rules is Vueform string (`'required|email|min:2'`) or array; ctx = `{ data, fieldName }`. Implement: required, nullable, email, url, integer, numeric, alpha, alpha_num, alpha_dash, min, max, between, size, digits, digits_between, gt/gte/lt/lte (field refs), in, not_in, regex, not_regex, same, different, confirmed, accepted, boolean, string, array, distinct, uuid, date, after/before(+_or_equal) with 'today' support, date_format (basic). Human error messages (":attribute must be…" style with fieldName).
- `src/logic/export.ts` — `treeToSchema(tree, settings): Record<string, unknown>` (BuilderElement[] → Vueform schema object: key=name, value=schema + children nested per structure semantics: container nesting → type object/group + schema, container2/3/4 → group + schema, list → element/object, tabs/steps → separate top-level `tabs`/`steps` objects referencing child element names — export shape `{ schema, tabs?, steps? }`). `generateVueCode(builderObject): string` — full SFC string using `<Vueform :schema="…">` (MIT renderer) with theme vars in a `<style>` block. `generateJson(builderObject): string` (pretty). Also `buildFormVars(settings)` helper if needed.
- `src/logic/templates.ts` — `templates: { label: string; builderObject: BuilderObject }[]` — at least: "Create account" (replica of the Vueform demo form: container2 first/last name + description, birthday date, country select, state select, phone, email + confirmation note, password, password again w/ confirmed rule, terms checkbox w/ accepted rule, marketing checkbox, submit button), "Contact us", "Job application" (uses steps, textarea, multifile), "Survey" (radiogroup, checkboxgroup, slider, toggle).

## Styling conventions
- Chrome: bg-chrome-800 panels, bg-chrome-900 canvas bg, borders border-chrome-700, text-chrome-200/300/400, accent for active states (bg-accent-600 etc.), rounded, 13-14px text.
- Canvas form controls: use inline styles/vars from `--vf-*` (e.g. `style="background: var(--vf-bg-input); border: var(--vf-border-width-input) solid var(--vf-border-color-input); border-radius: var(--vf-radius-input); padding: var(--vf-py-input) var(--vf-px-input); color: var(--vf-color-input)"`). Buttons: `--vf-bg-btn`/`--vf-color-on-primary`/`--vf-radius-btn`. Labels 14px medium. Descriptions `var(--vf-color-muted)` 13px.
- No external assets/CDNs. Icons inline SVG only.

## DnD protocol (shared)
- New element: dataTransfer type `application/x-new-element`, data = registry type.
- Move: dataTransfer type `application/x-move-element`, data = element id.
- Drop targets compute: root/container list + index (before/after hovered wrapper via bounding-box midpoint; "inside" when hovering empty container body). Show 2px accent indicator.
