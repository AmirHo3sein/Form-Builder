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

const text = computed(() => (props.value == null ? '' : String(props.value)))

/** `name` commits on change (blur/Enter) so the element isn't renamed per keystroke. */
const isName = computed(() => props.field.key === 'name')

function commit(e: Event) {
  const v = (e.target as HTMLInputElement).value
  emit('update:value', v === '' ? undefined : v)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <input
      type="text"
      class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
      :value="text"
      :placeholder="field.placeholder"
      spellcheck="false"
      @input="!isName && commit($event)"
      @change="isName && commit($event)"
    />
  </FieldRow>
</template>
