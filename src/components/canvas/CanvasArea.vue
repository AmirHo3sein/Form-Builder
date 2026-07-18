<script setup lang="ts">
/**
 * CanvasArea — center column of the builder. Hosts the floating toolbars,
 * the form card (editor / live preview / generated code) and the live-preview
 * data model panel.
 */
import { computed, reactive, ref, watch } from 'vue'
import type { BuilderElement, BuilderObject } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import { themeToCssVars } from '@/theme/presets'
import { getElementDefinition, hasElementDefinition } from '@/registry'
import { evaluateConditionValue } from '@/logic/conditions'
import { validateValue } from '@/logic/validation'
import { generateVueCode } from '@/logic/export'
import FormRenderer from './FormRenderer.vue'
import { useDnd } from './useDnd'

const builder = useBuilderStore()
const ui = useUiStore()
const { accept, performDrop } = useDnd()

/* ---------------- form card sizing / theming ---------------- */

const cardWidth = computed(() => {
  if (ui.device === 'mobile') {
    return builder.settings.fullWidth ? '100%' : `${builder.settings.width ?? 432}px`
  }
  return ui.device === 'tablet' ? '640px' : '960px'
})

const cardStyle = computed<Record<string, string>>(() => {
  const style: Record<string, string> = {
    ...themeToCssVars(builder.theme),
    width: cardWidth.value,
    maxWidth: '100%',
  }
  if (ui.previewDark) {
    Object.assign(style, {
      '--vf-bg-input': '#374151',
      '--vf-color-input': '#f3f4f6',
      '--vf-border-color-input': '#4b5563',
      '--vf-color-placeholder': '#6b7280',
      '--vf-bg-passive': '#4b5563',
      '--vf-bg-selected': '#374151',
      '--vf-bg-disabled': '#4b5563',
    })
  }
  return style
})

/* ---------------- live preview data model ---------------- */

const MULTI_TYPES = new Set([
  'checkboxgroup', 'checkboxBlocks', 'checkboxTabs', 'multiselect', 'tags',
  'dates', 'dateRange', 'rangeSlider', 'multifile', 'multiImage', 'gallery',
])
const BOOL_TYPES = new Set(['checkbox', 'toggle'])

/** Data-holding elements: not static, not containers. */
function isDataElement(el: BuilderElement): boolean {
  if (!hasElementDefinition(el.type)) return false
  const def = getElementDefinition(el.type)
  return !def.static && !def.container && def.category !== 'static'
}

function defaultValueFor(el: BuilderElement): unknown {
  if (el.schema.default !== undefined) {
    return JSON.parse(JSON.stringify(el.schema.default))
  }
  if (BOOL_TYPES.has(el.type)) return false
  if (MULTI_TYPES.has(el.type)) return []
  return null
}

const liveData = reactive<Record<string, unknown>>({})
const liveErrors = ref<Record<string, string[]>>({})

/** Add keys for new elements (optionally resetting all) and drop stale ones. */
function syncLiveData(reset = false) {
  const names = new Set<string>()
  for (const el of builder.allElements) {
    if (!isDataElement(el)) continue
    names.add(el.name)
    if (reset || !(el.name in liveData)) {
      liveData[el.name] = defaultValueFor(el)
    }
  }
  for (const key of Object.keys(liveData)) {
    if (!names.has(key)) delete liveData[key]
  }
}

syncLiveData()
watch(
  () => builder.allElements.map((el) => `${el.type}:${el.name}`).join('|'),
  () => syncLiveData(),
)
watch(
  () => ui.view,
  (v) => {
    if (v === 'preview') liveErrors.value = {}
  },
)

function fieldNameFor(el: BuilderElement): string {
  return String(el.schema.fieldName || el.schema.label || el.name)
}

function validateField(el: BuilderElement) {
  const errs = validateValue(liveData[el.name], el.schema.rules as string | string[] | undefined, {
    data: liveData,
    fieldName: fieldNameFor(el),
    name: el.name,
    ruleConditions: el.schema.ruleConditions as Record<string, unknown> | undefined,
  })
  if (errs.length) liveErrors.value = { ...liveErrors.value, [el.name]: errs }
  else {
    const next = { ...liveErrors.value }
    delete next[el.name]
    liveErrors.value = next
  }
}

function onFieldUpdate(name: string, value: unknown) {
  if (value === '__submit__') {
    onSubmit()
    return
  }
  if (value === '__reset__') {
    onReset()
    return
  }
  liveData[name] = value
  if (builder.settings.liveValidation === 'on') {
    const el = builder.allElements.find((e) => e.name === name)
    if (el && isDataElement(el)) validateField(el)
  } else if (liveErrors.value[name]) {
    // clear an existing error once the user edits the field again
    const el = builder.allElements.find((e) => e.name === name)
    if (el && isDataElement(el)) validateField(el)
  }
}

/** Data that would be submitted (fields with submit !== false). */
const submitData = computed(() => {
  const out: Record<string, unknown> = {}
  for (const el of builder.allElements) {
    if (!isDataElement(el)) continue
    if (el.schema.submit === false) continue
    if (el.name in liveData) out[el.name] = liveData[el.name]
  }
  return out
})

const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2500)
}

function onSubmit() {
  const next: Record<string, string[]> = {}
  for (const el of builder.allElements) {
    if (!isDataElement(el)) continue
    if (!evaluateConditionValue(el.schema.conditions, liveData)) continue
    const errs = validateValue(liveData[el.name], el.schema.rules as string | string[] | undefined, {
      data: liveData,
      fieldName: fieldNameFor(el),
      name: el.name,
      ruleConditions: el.schema.ruleConditions as Record<string, unknown> | undefined,
    })
    if (errs.length) next[el.name] = errs
  }
  liveErrors.value = next
  if (Object.keys(next).length === 0) {
    showToast('Form submitted')
    console.log('[Formable] submitted data:', JSON.parse(JSON.stringify(submitData.value)))
  }
}

function onReset() {
  syncLiveData(true)
  liveErrors.value = {}
}

/* ---------------- editor root drop zone ---------------- */

const rootOver = ref(false)
const emptyErrors: Record<string, string[]> = {}

function onRootDragOver(e: DragEvent) {
  if (accept(e)) rootOver.value = true
}

function onRootDrop(e: DragEvent) {
  rootOver.value = false
  performDrop(e, null, builder.tree.length)
}

/* ---------------- code view ---------------- */

const code = computed(() => {
  if (ui.view !== 'code') return ''
  try {
    return generateVueCode(JSON.parse(builder.snapshot()) as BuilderObject)
  } catch (err) {
    return `<!-- Failed to generate code: ${err instanceof Error ? err.message : String(err)} -->`
  }
})

/* ---------------- toolbar actions ---------------- */

function confirmClear() {
  if (window.confirm('Clear the form? This removes all elements.')) {
    builder.clearForm()
  }
}
</script>

<template>
  <div class="relative h-full min-w-0 overflow-hidden bg-chrome-900">
    <!-- scrollable canvas -->
    <div
      class="panel-scroll h-full overflow-auto px-16"
      @click="builder.selectedId = null"
    >
      <!-- ============ EDITOR ============ -->
      <template v-if="ui.view === 'editor'">
        <div
          class="mx-auto my-10 rounded-lg p-8 shadow-xl"
          :class="ui.previewDark ? 'vf-dark bg-[#1f2937]' : 'bg-white'"
          :style="cardStyle"
        >
          <!-- empty state -->
          <div
            v-if="builder.isEmpty"
            class="rounded-lg border-2 border-dashed px-6 py-14 text-center text-sm transition-colors"
            :class="
              rootOver
                ? 'border-accent-500 bg-accent-500/5 text-accent-500'
                : ui.previewDark
                  ? 'border-gray-600 text-gray-500'
                  : 'border-gray-300 text-gray-400'
            "
            @dragover="onRootDragOver"
            @dragleave="rootOver = false"
            @drop="onRootDrop"
          >
            Drag elements here
          </div>

          <template v-else>
            <FormRenderer
              :elements="builder.tree"
              :live="false"
              :data="liveData"
              :errors="emptyErrors"
            />
            <!-- append-at-end drop zone -->
            <div
              class="relative h-10"
              @dragover="onRootDragOver"
              @dragleave="rootOver = false"
              @drop="onRootDrop"
            >
              <div
                v-if="rootOver"
                class="pointer-events-none absolute left-0 right-0 top-2 h-0.5 rounded bg-accent-500"
              />
            </div>
          </template>
        </div>
      </template>

      <!-- ============ PREVIEW ============ -->
      <template v-else-if="ui.view === 'preview'">
        <form
          novalidate
          class="mx-auto my-10 rounded-lg p-8 shadow-xl"
          :class="ui.previewDark ? 'vf-dark bg-[#1f2937]' : 'bg-white'"
          :style="cardStyle"
          @submit.prevent="onSubmit"
          @reset.prevent="onReset"
        >
          <div
            v-if="builder.isEmpty"
            class="py-10 text-center text-sm"
            :class="ui.previewDark ? 'text-gray-500' : 'text-gray-400'"
          >
            The form is empty — add elements in the editor.
          </div>
          <FormRenderer
            v-else
            :elements="builder.tree"
            :live="true"
            :data="liveData"
            :errors="liveErrors"
            @update="onFieldUpdate"
          />
        </form>

        <!-- data model panel -->
        <div
          class="mx-auto -mt-4 mb-10 overflow-hidden rounded-lg border border-chrome-700 bg-chrome-800"
          :style="{ width: cardWidth, maxWidth: '100%' }"
        >
          <div
            class="border-b border-chrome-700 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-chrome-400"
          >
            Model
          </div>
          <pre
            class="panel-scroll overflow-auto p-4 text-[12.5px] leading-relaxed text-accent-400"
          >{{ JSON.stringify(submitData, null, 2) }}</pre>
        </div>
      </template>

      <!-- ============ CODE ============ -->
      <template v-else>
        <div
          class="mx-auto my-10 max-w-full overflow-hidden rounded-lg border border-chrome-700 bg-chrome-950 shadow-xl"
          style="width: 960px"
        >
          <div
            class="flex items-center justify-between border-b border-chrome-700 px-4 py-2"
          >
            <span
              class="text-[11px] font-semibold uppercase tracking-wider text-chrome-400"
            >
              {{ builder.settings.name || 'MyForm' }}.vue
            </span>
          </div>
          <pre
            class="panel-scroll overflow-auto p-5 text-[13px] leading-relaxed text-chrome-200"
          >{{ code }}</pre>
        </div>
      </template>
    </div>

    <!-- ============ LEFT FLOATING TOOLBAR ============ -->
    <div
      class="absolute left-3 top-3 z-20 flex flex-col gap-1 rounded-lg border border-chrome-700 bg-chrome-800 p-1 shadow-lg"
    >
      <!-- view: editor -->
      <button
        type="button"
        title="Editor"
        class="flex h-8 w-8 items-center justify-center rounded"
        :class="ui.view === 'editor' ? 'bg-accent-600 text-white' : 'text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'"
        @click="ui.view = 'editor'"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        </svg>
      </button>
      <!-- view: preview -->
      <button
        type="button"
        title="Preview"
        class="flex h-8 w-8 items-center justify-center rounded"
        :class="ui.view === 'preview' ? 'bg-accent-600 text-white' : 'text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'"
        @click="ui.view = 'preview'"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>
      <!-- view: code -->
      <button
        type="button"
        title="Code"
        class="flex h-8 w-8 items-center justify-center rounded"
        :class="ui.view === 'code' ? 'bg-accent-600 text-white' : 'text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'"
        @click="ui.view = 'code'"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      </button>

      <div class="mx-1 h-px bg-chrome-700" />

      <!-- device: mobile -->
      <button
        type="button"
        title="Mobile"
        class="flex h-8 w-8 items-center justify-center rounded"
        :class="ui.device === 'mobile' ? 'bg-chrome-700 text-white' : 'text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'"
        @click="ui.device = 'mobile'"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="7" y="2" width="10" height="20" rx="2" />
          <path d="M11 18h2" />
        </svg>
      </button>
      <!-- device: tablet -->
      <button
        type="button"
        title="Tablet"
        class="flex h-8 w-8 items-center justify-center rounded"
        :class="ui.device === 'tablet' ? 'bg-chrome-700 text-white' : 'text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'"
        @click="ui.device = 'tablet'"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M11 17h2" />
        </svg>
      </button>
      <!-- device: desktop -->
      <button
        type="button"
        title="Desktop"
        class="flex h-8 w-8 items-center justify-center rounded"
        :class="ui.device === 'desktop' ? 'bg-chrome-700 text-white' : 'text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'"
        @click="ui.device = 'desktop'"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="4" width="20" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </svg>
      </button>

      <div class="mx-1 h-px bg-chrome-700" />

      <!-- preview dark toggle -->
      <button
        type="button"
        :title="ui.previewDark ? 'Light preview' : 'Dark preview'"
        class="flex h-8 w-8 items-center justify-center rounded"
        :class="ui.previewDark ? 'bg-chrome-700 text-white' : 'text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'"
        @click="ui.previewDark = !ui.previewDark"
      >
        <svg v-if="ui.previewDark" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        <svg v-else viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        </svg>
      </button>

      <div class="mx-1 h-px bg-chrome-700" />

      <!-- collapse left panel -->
      <button
        type="button"
        :title="ui.leftOpen ? 'Collapse left panel' : 'Open left panel'"
        class="flex h-8 w-8 items-center justify-center rounded text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200"
        @click="ui.leftOpen = !ui.leftOpen"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="ui.leftOpen ? '' : 'rotate-180'">
          <polyline points="11 17 6 12 11 7" />
          <polyline points="18 17 13 12 18 7" />
        </svg>
      </button>
      <!-- clear form -->
      <button
        type="button"
        title="Clear form"
        class="flex h-8 w-8 items-center justify-center rounded text-chrome-400 hover:bg-chrome-700 hover:text-red-400"
        @click="confirmClear"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 6h18" />
          <path d="M8 6V4h8v2" />
          <path d="M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      </button>
    </div>

    <!-- ============ RIGHT FLOATING TOOLBAR ============ -->
    <div
      class="absolute right-3 top-3 z-20 flex flex-col gap-1 rounded-lg border border-chrome-700 bg-chrome-800 p-1 shadow-lg"
    >
      <button
        type="button"
        title="Undo"
        class="flex h-8 w-8 items-center justify-center rounded text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200 disabled:pointer-events-none disabled:opacity-40"
        :disabled="!builder.canUndo"
        @click="builder.undo()"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </svg>
      </button>
      <button
        type="button"
        title="Redo"
        class="flex h-8 w-8 items-center justify-center rounded text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200 disabled:pointer-events-none disabled:opacity-40"
        :disabled="!builder.canRedo"
        @click="builder.redo()"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m15 14 5-5-5-5" />
          <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
        </svg>
      </button>

      <div class="mx-1 h-px bg-chrome-700" />

      <!-- collapse right panel -->
      <button
        type="button"
        :title="ui.rightOpen ? 'Collapse right panel' : 'Open right panel'"
        class="flex h-8 w-8 items-center justify-center rounded text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200"
        @click="ui.rightOpen = !ui.rightOpen"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="ui.rightOpen ? '' : 'rotate-180'">
          <polyline points="13 17 18 12 13 7" />
          <polyline points="6 17 11 12 6 7" />
        </svg>
      </button>
    </div>

    <!-- toast -->
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      leave-active-class="transition duration-200 ease-in"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="toast"
        class="absolute bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-accent-600 px-4 py-2 text-sm font-medium text-white shadow-lg"
      >
        {{ toast }}
      </div>
    </transition>
  </div>
</template>
