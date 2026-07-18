<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

const BOOL_TYPES = new Set(['checkbox', 'toggle', 'radio'])
const NUMBER_TYPES = new Set(['number', 'slider', 'verticalSlider'])
const MULTI_TYPES = new Set([
  'checkboxgroup', 'checkboxBlocks', 'checkboxTabs',
  'multiselect', 'tags', 'dates', 'dateRange',
  'multifile', 'multiImage', 'gallery', 'rangeSlider',
])
/** Multi types whose entries should be numbers when numeric */
const NUMERIC_MULTI = new Set(['rangeSlider'])

const mode = computed<'boolean' | 'number' | 'multi' | 'text'>(() => {
  const type = props.element?.type ?? ''
  if (BOOL_TYPES.has(type)) return 'boolean'
  if (NUMBER_TYPES.has(type)) return 'number'
  if (MULTI_TYPES.has(type)) return 'multi'
  return 'text'
})

/* -- boolean ----------------------------------------------------------- */

const on = computed(() => props.value === true)

function toggle() {
  // Off emits undefined (no default) rather than false, keeping schema clean.
  emit('update:value', on.value ? undefined : true)
}

/* -- number ------------------------------------------------------------ */

const numText = computed(() =>
  typeof props.value === 'number' || typeof props.value === 'string' ? String(props.value) : '',
)

function onNumber(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  if (raw === '') {
    emit('update:value', undefined)
    return
  }
  const n = Number(raw)
  emit('update:value', Number.isNaN(n) ? undefined : n)
}

/* -- multi (comma separated → array) ----------------------------------- */

const multiText = computed(() =>
  Array.isArray(props.value) ? props.value.map(String).join(', ') : props.value == null ? '' : String(props.value),
)

function onMulti(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  const parts = raw.split(',').map((s) => s.trim()).filter((s) => s !== '')
  if (!parts.length) {
    emit('update:value', undefined)
    return
  }
  const numeric = NUMERIC_MULTI.has(props.element?.type ?? '')
  emit(
    'update:value',
    parts.map((p) => (numeric && /^-?\d+(\.\d+)?$/.test(p) ? Number(p) : p)),
  )
}

/* -- text -------------------------------------------------------------- */

const text = computed(() => (props.value == null ? '' : String(props.value)))

function onText(e: Event) {
  const v = (e.target as HTMLInputElement).value
  emit('update:value', v === '' ? undefined : v)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <button
      v-if="mode === 'boolean'"
      type="button"
      role="switch"
      :aria-checked="on"
      class="relative block h-[18px] w-[34px] rounded-full transition-colors duration-150"
      :class="on ? 'bg-accent-600' : 'bg-chrome-600 hover:bg-chrome-400/60'"
      @click="toggle"
    >
      <span
        class="absolute top-[2px] left-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform duration-150"
        :class="on ? 'translate-x-4' : ''"
      />
    </button>

    <input
      v-else-if="mode === 'number'"
      type="number"
      class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
      :value="numText"
      :placeholder="field.placeholder"
      @input="onNumber"
    />

    <!-- comma separated; committed on change so typing commas isn't disrupted -->
    <input
      v-else-if="mode === 'multi'"
      type="text"
      class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
      :value="multiText"
      :placeholder="field.placeholder ?? 'value1, value2, …'"
      spellcheck="false"
      @change="onMulti"
    />

    <input
      v-else
      type="text"
      class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
      :value="text"
      :placeholder="field.placeholder"
      spellcheck="false"
      @input="onText"
    />
  </FieldRow>
</template>
