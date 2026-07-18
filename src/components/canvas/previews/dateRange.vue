<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { schemaStr } from './_date'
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
const labelPosition = computed(() => (str('labelPosition') === 'left' ? 'left' : 'top'))

/** value = [from, to] */
const range = computed<[string, string]>(() => {
  const v = props.live ? props.value : s.value.default
  if (Array.isArray(v)) {
    return [
      typeof v[0] === 'string' ? v[0] : '',
      typeof v[1] === 'string' ? v[1] : '',
    ]
  }
  return ['', '']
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

function setPart(index: 0 | 1, e: Event) {
  const v = (e.target as HTMLInputElement).value
  const next: [string, string] = [...range.value]
  next[index] = v
  emit('update:value', next[0] || next[1] ? next : undefined)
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

      <div class="flex items-center gap-2" :style="boxStyle">
        <template v-if="live">
          <input
            type="date"
            class="min-w-0 flex-1 bg-transparent outline-none"
            style="color: inherit; font: inherit"
            :value="range[0]"
            :min="str('min') || undefined"
            :max="range[1] || str('max') || undefined"
            :disabled="disabled"
            aria-label="From date"
            @input="setPart(0, $event)"
          />
          <span class="shrink-0 select-none" style="color: var(--vf-color-muted)">&mdash;</span>
          <input
            type="date"
            class="min-w-0 flex-1 bg-transparent outline-none"
            style="color: inherit; font: inherit"
            :value="range[1]"
            :min="range[0] || str('min') || undefined"
            :max="str('max') || undefined"
            :disabled="disabled"
            aria-label="To date"
            @input="setPart(1, $event)"
          />
        </template>
        <template v-else>
          <span class="min-w-0 flex-1 select-none truncate" style="color: var(--vf-color-placeholder)">{{ str('placeholder') || 'Start date' }}</span>
          <span class="shrink-0 select-none" style="color: var(--vf-color-muted)">&mdash;</span>
          <span class="min-w-0 flex-1 select-none truncate" style="color: var(--vf-color-placeholder)">End date</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-4 w-4 shrink-0" style="color: var(--vf-color-muted)"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
        </template>
      </div>

      <div v-if="str('description')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('description') }}</div>
      <div v-if="errors && errors.length" class="text-[13px]" style="color: var(--vf-danger)">{{ errors[0] }}</div>
      <div v-if="str('after')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
    </div>
  </div>
</template>
