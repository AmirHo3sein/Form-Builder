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

/** <input type=color> only accepts #rrggbb */
const pickerHex = computed(() => {
  const v = text.value
  if (/^#[0-9a-f]{6}$/i.test(v)) return v
  if (/^#[0-9a-f]{3}$/i.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
  }
  return '#000000'
})

function commit(v: string) {
  emit('update:value', v === '' ? undefined : v)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <div class="flex items-center gap-1.5">
      <label
        class="relative h-[26px] w-[30px] shrink-0 cursor-pointer overflow-hidden rounded border border-chrome-600"
        :style="{ background: text || '#00000000' }"
        :title="text || 'Pick a color'"
      >
        <input
          type="color"
          class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          :value="pickerHex"
          @input="commit(($event.target as HTMLInputElement).value)"
        />
      </label>
      <input
        type="text"
        class="w-full min-w-0 flex-1 rounded border border-chrome-600 bg-chrome-900 px-2 py-1 font-mono text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
        :value="text"
        :placeholder="field.placeholder ?? '#000000'"
        spellcheck="false"
        @input="commit(($event.target as HTMLInputElement).value)"
      />
    </div>
  </FieldRow>
</template>
