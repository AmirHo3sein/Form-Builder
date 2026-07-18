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

function blockStyle(value: string, index: number) {
  const checked = isChecked(value)
  const last = index === items.value.length - 1
  return {
    background: checked ? 'var(--vf-bg-selected)' : 'var(--vf-bg-input)',
    borderWidth: '1px',
    borderColor: checked ? 'var(--vf-primary)' : 'var(--vf-border-color-input)',
    borderTopLeftRadius: index === 0 ? 'var(--vf-radius-input)' : '0',
    borderTopRightRadius: index === 0 ? 'var(--vf-radius-input)' : '0',
    borderBottomLeftRadius: last ? 'var(--vf-radius-input)' : '0',
    borderBottomRightRadius: last ? 'var(--vf-radius-input)' : '0',
    marginTop: index === 0 ? '0' : '-1px',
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

      <div class="flex flex-col" :class="{ 'pointer-events-none': !live || disabled }">
        <div
          v-if="!items.length"
          class="italic"
          style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)"
        >
          No options
        </div>
        <label
          v-for="(item, index) in items"
          :key="item.value"
          class="relative flex w-full items-start gap-2.5 border transition-colors"
          :class="[live && !disabled ? 'cursor-pointer' : '']"
          :style="blockStyle(item.value, index)"
          style="padding: var(--vf-py-input) var(--vf-px-input)"
          @click.prevent="toggle(item.value)"
        >
          <span
            class="mt-1 inline-flex shrink-0 items-center justify-center border transition-colors"
            :style="{
              width: 'var(--vf-checkbox-size)',
              height: 'var(--vf-checkbox-size)',
              borderRadius: 'var(--vf-radius-checkbox)',
              borderWidth: '1px',
              background: isChecked(item.value) ? 'var(--vf-primary)' : 'var(--vf-bg-input)',
              borderColor: isChecked(item.value) ? 'var(--vf-primary)' : 'var(--vf-border-color-input)',
            }"
          >
            <svg
              v-if="isChecked(item.value)"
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
          <span class="flex min-w-0 flex-col">
            <span style="font-size: var(--vf-font-size); line-height: var(--vf-line-height); color: var(--vf-color-input)">
              {{ item.label }}
            </span>
            <span
              v-if="item.description"
              style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)"
            >
              {{ item.description }}
            </span>
          </span>
        </label>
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
