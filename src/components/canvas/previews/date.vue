<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { dateHint, schemaAddon, schemaStr } from './_date'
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
const addon = (k: 'before' | 'after') => schemaAddon(s.value, k)

const labelText = computed(
  () => str('label') || (builder.settings.forceLabels === 'on' ? props.element.name : ''),
)
const disabled = computed(() => s.value.disabled === true)
const hint = computed(() => dateHint(s.value, 'date'))
const current = computed(() => (typeof props.value === 'string' ? props.value : ''))
const labelPosition = computed(() => (str('labelPosition') === 'left' ? 'left' : 'top'))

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

function onInput(e: Event) {
  const v = (e.target as HTMLInputElement).value
  emit('update:value', v || undefined)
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
        <span v-if="addon('before')" class="shrink-0 text-[13px]" style="color: var(--vf-color-muted)">{{ addon('before') }}</span>

        <input
          v-if="live"
          type="date"
          class="w-full min-w-0 bg-transparent outline-none"
          style="color: inherit; font: inherit"
          :value="current"
          :min="str('min') || undefined"
          :max="str('max') || undefined"
          :disabled="disabled"
          @input="onInput"
        />
        <template v-else>
          <span class="w-full select-none truncate" style="color: var(--vf-color-placeholder)">{{ hint }}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-4 w-4 shrink-0" style="color: var(--vf-color-muted)"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
        </template>

        <span v-if="addon('after')" class="shrink-0 text-[13px]" style="color: var(--vf-color-muted)">{{ addon('after') }}</span>
      </div>

      <div v-if="str('description')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('description') }}</div>
      <div v-if="errors && errors.length" class="text-[13px]" style="color: var(--vf-danger)">{{ errors[0] }}</div>
      <div v-if="str('after')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
    </div>
  </div>
</template>
