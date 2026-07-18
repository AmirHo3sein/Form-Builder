<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { dateHint, formatDateDisplay, schemaStr } from './_date'
import { fieldWrapperClass, fieldLabelClass, fieldBodyClass } from './_shared'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const builder = useBuilderStore()
const s = computed(() => props.element.schema)
const str = (k: string) => schemaStr(s.value, k)

const labelText = computed(
  () => str('label') || (builder.settings.forceLabels === 'on' ? props.element.name : ''),
)
const disabled = computed(() => s.value.disabled === true)
const hint = computed(() => dateHint(s.value, 'date'))
const draft = ref('')
const labelPosition = computed(() => (str('labelPosition') === 'left' ? 'left' : 'top'))

/** Selected dates — live value, or schema.default chips in editor mode */
const dates = computed<string[]>(() => {
  const v = props.live ? props.value : s.value.default
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
})

const boxStyle = computed(() => ({
  background: disabled.value ? 'var(--vf-bg-disabled)' : 'var(--vf-bg-input)',
  color: 'var(--vf-color-input)',
  borderStyle: 'solid',
  borderWidth: 'var(--vf-border-width-input)',
  borderColor: 'var(--vf-border-color-input)',
  borderRadius: 'var(--vf-radius-input)',
  padding: 'var(--vf-py-input) var(--vf-px-input)',
  minHeight: 'var(--vf-min-height-input)',
  fontSize: 'var(--vf-font-size)',
  lineHeight: 'var(--vf-line-height)',
}))

const chipStyle = {
  background: 'var(--vf-primary)',
  color: 'var(--vf-color-on-primary, #ffffff)',
  borderRadius: 'var(--vf-radius-tag)',
}

function add() {
  if (!draft.value || dates.value.includes(draft.value)) return
  emit('update:value', [...dates.value, draft.value].sort())
  draft.value = ''
}

function remove(d: string) {
  emit('update:value', dates.value.filter((x) => x !== d))
}
</script>

<template>
  <div :class="[disabled ? 'opacity-70' : '', fieldWrapperClass(labelPosition)]">
    <label v-if="labelText" class="flex items-center gap-1 text-[14px] font-medium" :class="fieldLabelClass(labelPosition)" style="color: var(--vf-color-input)">
      {{ labelText }}
      <span v-if="str('info')" :title="str('info')" class="inline-flex cursor-help" style="color: var(--vf-color-muted)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-3.5 w-3.5"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
      </span>
    </label>

    <div :class="fieldBodyClass(labelPosition)">
      <div v-if="str('before')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('before') }}</div>
      <div v-if="str('between')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('between') }}</div>

      <div class="flex flex-wrap items-center gap-1.5" :style="boxStyle">
        <span
          v-for="d in dates"
          :key="d"
          class="inline-flex items-center gap-1 px-1.5 py-0.5 text-[13px] leading-tight"
          :style="chipStyle"
        >
          {{ formatDateDisplay(d) }}
          <button
            v-if="live"
            type="button"
            class="-mr-0.5 inline-flex cursor-pointer opacity-70 hover:opacity-100"
            :aria-label="`Remove ${d}`"
            @click="remove(d)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="h-3 w-3"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </span>

        <template v-if="live">
          <input
            v-model="draft"
            type="date"
            class="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
            style="color: inherit"
            :min="str('min') || undefined"
            :max="str('max') || undefined"
            :disabled="disabled"
            @keydown.enter.prevent="add()"
          />
          <button
            type="button"
            class="shrink-0 cursor-pointer text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-50"
            style="color: var(--vf-primary)"
            :disabled="!draft"
            @click="add()"
          >
            Add
          </button>
        </template>
        <template v-else>
          <span v-if="!dates.length" class="w-full select-none truncate" style="color: var(--vf-color-placeholder)">{{ hint }}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ml-auto h-4 w-4 shrink-0" style="color: var(--vf-color-muted)"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
        </template>
      </div>

      <div v-if="str('description')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('description') }}</div>
      <div v-if="errors && errors.length" class="text-[13px]" style="color: var(--vf-danger)">{{ errors[0] }}</div>
      <div v-if="str('after')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
    </div>
  </div>
</template>
