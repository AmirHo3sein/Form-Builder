# Formable — Open-Source Vue Form Builder

A free, MIT-licensed drag & drop form builder for Vue 3, inspired by (and a
feature-for-feature clean-room alternative to) the commercial Vueform Builder.
Forms you design here export as plain JSON schemas or ready-to-use Vue single
file components that render with the MIT-licensed
[`@vueform/vueform`](https://github.com/vueform/vueform) framework — no paid
license required anywhere in the chain.

![Builder](docs/screenshot.png)

## Quick start

```bash
npm install
npm run dev      # start the builder at http://localhost:5173
npm run build    # production build
```

## Features

### Elements (60+)

- **Fields** — Short text, Number, Email, Phone (country selector), Password,
  URL, Location, Long text, Text editor (WYSIWYG), Signature (draw/type/upload),
  Checkbox, Checkbox group / blocks / tabs, Radio, Radio group / blocks / tabs,
  Toggle, Select (native & custom with search), Multiselect, Tags, Date,
  Datetime, Time, Multiple dates, Date range, Slider, Range slider, Vertical
  slider, File / Multi-file upload, Image / Multi-image upload, Gallery,
  Matrix, Matrix table, Captcha, Hidden input, Submit / Reset /
  Primary / Secondary / Danger buttons
- **Static** — H1–H4 headings, Paragraph, Quote, Image, Link, Divider, raw HTML
- **Structure** — Container, 2/3/4 columns, List (repeatable), Nested list,
  Tabs, Steps (multi-page forms with prev/next navigation)

### Builder

- Drag & drop from the element list, reorder and nest on the canvas with live
  drop indicators; double-click to append
- Element tree view with selection, duplicate/delete, and drag-reorder
- Element search and category filters
- Per-element config panels: Properties, Options, Data, Decorators, Layout
  (size + 12-column responsive grid per device), Validation rules, Conditions,
  Attributes
- Form settings: name, preview width, nesting, submission endpoint + method,
  live validation, size, default columns, force labels, float placeholders,
  display errors/messages
- Views: **Editor / Preview / Code** — preview is a fully live form with
  working validation, conditional visibility, and a live data-model inspector
- Device preview: mobile / tablet / desktop breakpoints (mobile-first columns)
- Light/dark form preview, collapsible side panels
- Undo/redo history + autosave to localStorage
- Templates: Create account, Contact us, Job application (steps), Survey

### Logic

- **Validation**: 40+ Laravel-style rules (`required`, `email`, `min:8`,
  `confirmed`, `accepted`, `between:1,10`, `regex:`, date rules with `today`,
  field references for `same`/`gt`/…) evaluated live in preview
- **Conditions**: Vueform-compatible syntax — `[field, value]`,
  `[field, op, value]` with `== != > >= < <= in not_in empty not_empty ^ $ *
  between`, AND lists and OR groups — hides elements (and skips their
  validation/data) in preview and in exported forms

### Theming

- Editable `--vf-*` CSS variables grouped by Colors / Fonts / Sizes & Spaces /
  Borders / Inputs / Controls, applied to the canvas live
- Presets: Vueform, Bootstrap, Material, Minimal
- Theme exports with the form (scoped CSS variables in the generated SFC)

### Export

- **Vue component** — a complete SFC using `<Vueform :schema="…">`, ready for
  any app with `@vueform/vueform` installed
- **JSON** — `{ form, schema, tabs?, steps?, theme }` builder object;
  download, copy, and re-import round-trip supported

## Architecture

```
src/
  types/          Shared TypeScript types (BuilderElement, ElementDefinition…)
  stores/         Pinia stores: builder (tree/settings/theme/history), ui
  registry/       Element definitions: fields, static, structure, extra
  logic/          conditions, validation, export codegen, templates, paths
  theme/          Default --vf-* variable values and presets
  components/
    shell/        Top bar, left panel (elements/tree), right panel
    canvas/       Canvas, form renderer, element wrapper, DnD, previews/*
    config/       Element config sections + field editors, settings/theme/export
```

See `ARCHITECTURE.md` for the full internal contracts.

## License

MIT. Not affiliated with Vueform/FormTools Ltd. "Vueform" is referenced only
for compatibility of the exported schema format with the MIT-licensed
`@vueform/vueform` renderer.
