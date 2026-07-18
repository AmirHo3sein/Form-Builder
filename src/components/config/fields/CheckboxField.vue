<script setup lang="ts">
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

function onChange(e: Event) {
  // Unchecked emits undefined (instead of false) to keep the schema clean.
  emit('update:value', (e.target as HTMLInputElement).checked ? true : undefined)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <input
      type="checkbox"
      class="h-3.5 w-3.5 cursor-pointer rounded border-chrome-600 bg-chrome-900 accent-accent-600"
      :checked="value === true"
      @change="onChange"
    />
  </FieldRow>
</template>
