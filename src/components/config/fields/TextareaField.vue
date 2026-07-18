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

function onInput(e: Event) {
  const v = (e.target as HTMLTextAreaElement).value
  emit('update:value', v === '' ? undefined : v)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info" stacked>
    <textarea
      rows="3"
      class="w-full resize-y rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] leading-snug text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
      :value="text"
      :placeholder="field.placeholder"
      spellcheck="false"
      @input="onInput"
    />
  </FieldRow>
</template>
