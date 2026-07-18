---
name: verify
description: Build, launch, and drive the Formable form builder end-to-end with headless Chrome, capturing screenshots as evidence.
---

# Verifying the form builder

## Build & launch

```bash
npm run build                  # vue-tsc + vite build; must be clean
npm run dev -- --port 5199     # dev server (run in background)
```

## Drive (headless Chrome via puppeteer-core)

System Chrome exists at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
Install `puppeteer-core` in the scratchpad (NOT the project) and launch with that
`executablePath`. Register ONE global `page.on('dialog', d => d.accept().catch(()=>{}))`
— the app uses `confirm()` for template load/reset/clear.

Useful hooks:
- Element rows in the left panel are `[draggable="true"]`; **double-click adds
  the element to the form root** (easiest scripted add).
- Canvas element wrappers carry `data-el-id` / `data-el-type` attributes
  (editor mode only).
- Toolbar buttons are matched by `title` attribute: editor/preview/code,
  mobile/tablet/desktop, undo/redo, dark.
- Real HTML5 DnD works with synthetic events: create one `DataTransfer`,
  dispatch `dragstart` on the source row, then `dragover` + `drop` (with
  clientX/clientY inside the target) on the target, then `dragend`.
- Form-card inputs are distinguishable by position: bounding rect
  `left > 400 && right < 1300` (panels are dark chrome at the edges).
- Start clean: `localStorage.clear()` + reload (state autosaves to
  `vue-builder` / `vue-builder-history`).

## Flows worth driving

1. Add elements (dblclick) → canvas renders them, config panel opens.
2. Preview mode → type in inputs, watch the Model JSON panel update.
3. Load "Create account" template → submit empty → validation errors appear
   ("The password field is required.", "The terms must be accepted.").
4. Conditions: in preview select Country = United States → State select appears.
5. Theme tab → change primary color → submit button recolors live.
6. Export tab → Vue component/JSON output, Copy/Download/Import.
7. DnD: drag "2 columns" onto canvas, drag a field into a column.
8. Undo/redo, device widths, tree view, dark preview.

## Gotchas

- Screenshot after ~250ms settle; Vite HMR can flash.
- `page.on('pageerror')` should stay empty — any entry is a finding.
