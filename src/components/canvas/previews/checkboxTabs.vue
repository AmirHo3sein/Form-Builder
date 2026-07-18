<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { normalizeItems, toValueArray } from './_items'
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

const items = computed(() => normalizeItems(s.value.items))
const selected = computed(() => toValueArray(props.live ? props.value : s.value.default))

function isChecked(value: string) {
  return selected.value.includes(value)
}

function toggle(value: string) {
  if (!props.live || disabled.value) return
  const next = isChecked(value)
    ? selected.value.filter((v) => v !== value)
    : [...selected.value, value]
  emit('update:value', next)
}

function tabStyle(value: string, index: number) {
  const checked = isChecked(value)
  const last = index === items.value.length - 1
  return {
    background: checked ? 'var(--vf-primary)' : 'var(--vf-bg-input)',
    color: checked ? 'var(--vf-color-on-primary)' : 'var(--vf-color-input)',
    borderWidth: '1px',
    borderColor: checked ? 'var(--vf-primary)' : 'var(--vf-border-color-input)',
    borderTopLeftRadius: index === 0 ? 'var(--vf-radius-input)' : '0',
    borderBottomLeftRadius: index === 0 ? 'var(--vf-radius-input)' : '0',
    borderTopRightRadius: last ? 'var(--vf-radius-input)' : '0',
    borderBottomRightRadius: last ? 'var(--vf-radius-input)' : '0',
    marginLeft: index === 0 ? '0' : '-1px',
    padding: 'var(--vf-py-input) var(--vf-px-input)',
    zIndex: checked ? 1 : 0,
  }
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

      <div class="flex w-full" :class="{ 'pointer-events-none': !live || disabled }">
        <div
          v-if="!items.length"
          class="italic"
          style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)"
        >
          No options
        </div>
        <button
          v-for="(item, index) in items"
          :key="item.value"
          type="button"
          :tabindex="live ? 0 : -1"
          class="relative flex-1 truncate border text-center transition-colors"
          :class="[live && !disabled ? 'cursor-pointer' : '']"
          :style="tabStyle(item.value, index)"
          style="font-size: var(--vf-font-size); line-height: var(--vf-line-height)"
          @click="toggle(item.value)"
        >
          {{ item.label }}
        </button>
      </div>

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
