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

const current = computed(() => (props.value == null ? '' : String(props.value)))

function onChange(e: Event) {
  const raw = (e.target as HTMLSelectElement).value
  const opt = props.field.options?.find((o) => String(o.value) === raw)
  const v = opt ? opt.value : raw
  emit('update:value', v === '' ? undefined : v)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <select
      class="w-full cursor-pointer rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none focus:border-accent-500"
      :value="current"
      @change="onChange"
    >
      <option
        v-for="opt in field.options ?? []"
        :key="String(opt.value)"
        :value="String(opt.value)"
      >
        {{ opt.label }}
      </option>
    </select>
  </FieldRow>
</template>
