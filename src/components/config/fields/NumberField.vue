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

const num = computed(() =>
  typeof props.value === 'number' || typeof props.value === 'string'
    ? String(props.value)
    : '',
)

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  if (raw === '') {
    emit('update:value', undefined)
    return
  }
  const n = Number(raw)
  emit('update:value', Number.isNaN(n) ? undefined : n)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <input
      type="number"
      class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
      :value="num"
      :placeholder="field.placeholder"
      :min="field.min"
      :max="field.max"
      :step="field.step"
      @input="onInput"
    />
  </FieldRow>
</template>
