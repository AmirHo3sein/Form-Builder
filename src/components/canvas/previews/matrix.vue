<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { fieldWrapperClass, fieldLabelClass, fieldBodyClass } from './_shared'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const builder = useBuilderStore()

interface Item {
  value: string
  label: string
}

/** Normalize rows/cols the same way `items` are normalized elsewhere */
function normalizeItems(raw: unknown): Item[] {
  if (Array.isArray(raw)) {
    return raw.map((it) => {
      if (it !== null && typeof it === 'object') {
        const o = it as Record<string, unknown>
        const value = String(o.value ?? o.label ?? '')
        return { value, label: String(o.label ?? value) }
      }
      return { value: String(it), label: String(it) }
    })
  }
  if (raw !== null && typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>).map(([value, label]) => ({
      value,
      label: String(label),
    }))
  }
  return []
}

const cols = computed(() => normalizeItems(props.element.schema.cols))
const rows = computed(() => normalizeItems(props.element.schema.rows))

const inputType = computed<'radio' | 'checkbox' | 'text'>(() => {
  const t = props.element.schema.inputType
  return t === 'checkbox' || t === 'text' ? t : 'radio'
})

const labelText = computed(() => {
  const l = props.element.schema.label
  if (typeof l === 'string' && l.trim()) return l
  return builder.settings.forceLabels === 'on' ? props.element.name : ''
})

const infoText = computed(() => {
  const i = props.element.schema.info
  return typeof i === 'string' ? i : ''
})

const descriptionText = computed(() => {
  const d = props.element.schema.description
  return typeof d === 'string' ? d : ''
})

const labelPosition = computed(() =>
  props.element.schema.labelPosition === 'left' ? 'left' : 'top',
)

/** In editor mode reflect schema.default so the preview looks realistic */
const val = computed<Record<string, unknown>>(() => {
  const source = props.live ? props.value : props.element.schema.default
  return source !== null && typeof source === 'object' && !Array.isArray(source)
    ? (source as Record<string, unknown>)
    : {}
})

/* ------------------------------ cell state ------------------------------ */

function radioChecked(row: string, col: string): boolean {
  return val.value[row] === col
}

function setRadio(row: string, col: string) {
  emit('update:value', { ...val.value, [row]: col })
}

function checkboxChecked(row: string, col: string): boolean {
  const v = val.value[row]
  return Array.isArray(v) && v.includes(col)
}

function toggleCheckbox(row: string, col: string, checked: boolean) {
  const current = val.value[row]
  const list = Array.isArray(current) ? current.filter((v) => v !== col) : []
  if (checked) list.push(col)
  emit('update:value', { ...val.value, [row]: list })
}

function textValue(row: string, col: string): string {
  const v = val.value[row]
  if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
    const cell = (v as Record<string, unknown>)[col]
    return cell === undefined || cell === null ? '' : String(cell)
  }
  return ''
}

function setText(row: string, col: string, event: Event) {
  const text = (event.target as HTMLInputElement).value
  const current = val.value[row]
  const rowVal =
    current !== null && typeof current === 'object' && !Array.isArray(current)
      ? { ...(current as Record<string, unknown>) }
      : {}
  rowVal[col] = text
  emit('update:value', { ...val.value, [row]: rowVal })
}

/* ------------------------------- styling -------------------------------- */

const border = '1px solid var(--vf-border-color-input)'

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse' as const,
  fontSize: 'var(--vf-font-size-small)',
}

const headCellStyle = {
  border,
  background: 'var(--vf-gray-50)',
  padding: '0.4375rem 0.625rem',
  fontWeight: 500 as const,
  textAlign: 'center' as const,
}

const rowHeadStyle = {
  border,
  background: 'var(--vf-gray-50)',
  padding: '0.4375rem 0.625rem',
  fontWeight: 500 as const,
  textAlign: 'left' as const,
  whiteSpace: 'nowrap' as const,
}

const checkCellStyle = {
  border,
  padding: '0.4375rem 0.625rem',
  textAlign: 'center' as const,
  verticalAlign: 'middle' as const,
}

const textCellStyle = {
  border,
  padding: '0',
  verticalAlign: 'middle' as const,
}

const controlStyle = {
  accentColor: 'var(--vf-primary)',
  width: 'var(--vf-checkbox-size)',
  height: 'var(--vf-checkbox-size)',
  verticalAlign: 'middle' as const,
}

const textInputStyle = {
  display: 'block',
  width: '100%',
  minWidth: '5rem',
  border: 'none',
  background: 'transparent',
  padding: 'var(--vf-py-input) var(--vf-px-input)',
  color: 'var(--vf-color-input)',
  font: 'inherit',
  outline: 'none',
}
</script>

<template>
  <div :class="fieldWrapperClass(labelPosition)">
    <label
      v-if="labelText"
      class="text-[14px] font-medium"
      :class="fieldLabelClass(labelPosition)"
      :title="infoText || undefined"
    >{{ labelText }}</label>

    <div :class="fieldBodyClass(labelPosition)">
    <div
      v-if="!rows.length || !cols.length"
      class="rounded border border-dashed px-3 py-4 text-center text-[13px]"
      style="border-color: var(--vf-border-color-input); color: var(--vf-color-muted)"
    >
      No rows or columns defined — add them under Matrix options.
    </div>

    <div
      v-else
      class="overflow-x-auto"
      :class="{ 'pointer-events-none select-none': !live }"
    >
      <table :style="tableStyle">
        <thead>
          <tr>
            <th :style="headCellStyle" aria-hidden="true"></th>
            <th v-for="col in cols" :key="col.value" :style="headCellStyle" scope="col">
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.value">
            <th :style="rowHeadStyle" scope="row">{{ row.label }}</th>
            <td
              v-for="col in cols"
              :key="col.value"
              :style="inputType === 'text' ? textCellStyle : checkCellStyle"
            >
              <input
                v-if="inputType === 'radio'"
                type="radio"
                :name="`${element.name}-${row.value}`"
                :checked="radioChecked(row.value, col.value)"
                :tabindex="live ? undefined : -1"
                :style="controlStyle"
                @change="setRadio(row.value, col.value)"
              />
              <input
                v-else-if="inputType === 'checkbox'"
                type="checkbox"
                :checked="checkboxChecked(row.value, col.value)"
                :tabindex="live ? undefined : -1"
                :style="{ ...controlStyle, borderRadius: 'var(--vf-radius-checkbox)' }"
                @change="toggleCheckbox(row.value, col.value, ($event.target as HTMLInputElement).checked)"
              />
              <input
                v-else
                type="text"
                class="matrix-text-input"
                :value="textValue(row.value, col.value)"
                :tabindex="live ? undefined : -1"
                :style="textInputStyle"
                @input="setText(row.value, col.value, $event)"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="descriptionText" class="text-[13px]" style="color: var(--vf-color-muted)">
      {{ descriptionText }}
    </p>

    <template v-if="errors && errors.length">
      <p v-for="(err, i) in errors" :key="i" class="text-[13px]" style="color: var(--vf-danger)">
        {{ err }}
      </p>
    </template>
    </div>
  </div>
</template>

<style scoped>
.matrix-text-input:focus {
  box-shadow: inset 0 0 0 var(--vf-ring-width) var(--vf-ring-color);
}
</style>
