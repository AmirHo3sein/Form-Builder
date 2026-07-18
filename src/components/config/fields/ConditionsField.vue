<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'
import ConditionsModal from '../ConditionsModal.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

const open = ref(false)

/** Count individual condition tuples in a conditions.ts-shaped array (flattening OR-groups). */
function countConditions(v: unknown): number {
  if (!Array.isArray(v)) return 0
  let n = 0
  for (const entry of v) {
    if (!Array.isArray(entry) || entry.length === 0) continue
    if (Array.isArray(entry[0])) n += entry.filter((t) => Array.isArray(t)).length
    else n += 1
  }
  return n
}

const summary = computed(() => {
  const v = props.value
  if (typeof v === 'string') return v.trim() ? '1 expression set' : 'No conditions yet'
  const n = countConditions(v)
  return n === 0 ? 'No conditions yet' : `${n} condition${n === 1 ? '' : 's'} set`
})
</script>

<template>
  <FieldRow :label="field.label" :info="field.info" stacked>
    <div class="flex items-center justify-between gap-2 rounded border border-chrome-700 bg-chrome-850 px-2 py-1.5">
      <span class="text-[12px] text-chrome-300">{{ summary }}</span>
      <button
        type="button"
        class="shrink-0 text-[12px] font-medium text-accent-500 hover:text-accent-400"
        @click="open = true"
      >
        Edit
      </button>
    </div>
    <ConditionsModal
      v-model:open="open"
      :model-value="value"
      :subtitle="`${element?.name ?? ''} / visibility`"
      :exclude-element-id="element?.id"
      @save="emit('update:value', $event)"
    />
  </FieldRow>
</template>
