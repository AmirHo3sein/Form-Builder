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
const s = computed(() => props.element.schema)

const label = computed(() => {
  const l = s.value.label as string | undefined
  if (l) return l
  return builder.settings.forceLabels === 'on' ? props.element.name : ''
})
const info = computed(() => (s.value.info as string) || '')
const description = computed(() => (s.value.description as string) || '')
const disabled = computed(() => !!s.value.disabled)
const firstError = computed(() => props.errors?.[0])
const labelPosition = computed(() => (s.value.labelPosition === 'left' ? 'left' : 'top'))

const trueValue = computed(() => (s.value.trueValue as unknown) ?? true)
const falseValue = computed(() => (s.value.falseValue as unknown) ?? false)

const current = computed(() => (props.live ? props.value : s.value.default))
const checked = computed(() => {
  const c = current.value
  if (c == null || c === false || c === falseValue.value) return c === trueValue.value
  return c === trueValue.value || String(c) === String(trueValue.value)
})

function toggle() {
  if (!props.live || disabled.value) return
  emit('update:value', checked.value ? falseValue.value : trueValue.value)
}
</script>

<template>
  <div :class="[{ 'opacity-60': disabled }, fieldWrapperClass(labelPosition)]">
    <label
      v-if="label"
      class="flex items-center gap-1.5 font-medium"
      :class="fieldLabelClass(labelPosition)"
      style="font-size: 0.875rem; color: var(--vf-color-input)"
    >
      <span>{{ label }}</span>
      <span
        v-if="info"
        :title="info"
        class="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full text-[9px] font-bold"
        style="background: var(--vf-bg-passive); color: var(--vf-color-muted)"
        >?</span
      >
    </label>

    <div :class="fieldBodyClass(labelPosition)">
      <div v-if="s.between" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.between }}</div>
      <div v-if="s.before" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.before }}</div>

      <label
        class="flex w-fit items-start gap-2"
        :class="[live && !disabled ? 'cursor-pointer' : 'pointer-events-none']"
        @click.prevent="toggle"
      >
        <span
          class="mt-0.5 inline-flex shrink-0 items-center justify-center border transition-colors"
          :style="{
            width: 'var(--vf-checkbox-size)',
            height: 'var(--vf-checkbox-size)',
            borderRadius: 'var(--vf-radius-checkbox)',
            borderWidth: '1px',
            background: checked ? 'var(--vf-primary)' : disabled ? 'var(--vf-bg-disabled)' : 'var(--vf-bg-input)',
            borderColor: checked ? 'var(--vf-primary)' : 'var(--vf-border-color-input)',
          }"
        >
          <svg
            v-if="checked"
            viewBox="0 0 16 16"
            class="h-[72%] w-[72%]"
            fill="none"
            stroke="var(--vf-color-on-primary)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 8.5 6.5 12 13 4.5" />
          </svg>
        </span>
        <span style="font-size: var(--vf-font-size); line-height: var(--vf-line-height); color: var(--vf-color-input)">
          {{ (s.text as string) || 'Checkbox' }}
        </span>
      </label>

      <div v-if="description" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">
        {{ description }}
      </div>
      <div v-if="firstError" style="font-size: var(--vf-font-size-small); color: var(--vf-danger)">
        {{ firstError }}
      </div>
      <div v-if="s.after" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.after }}</div>
    </div>
  </div>
</template>
