<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

/**
 * Default / On / Off segmented control.
 * For element schema keys: 'default' → undefined (key removed),
 * 'on' → true, 'off' → false. Reading also tolerates the tristate strings
 * ('on'/'off') so the component stays usable for settings-style values.
 */
const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

type Seg = 'default' | 'on' | 'off'

const segments: { key: Seg; label: string }[] = [
  { key: 'default', label: 'Default' },
  { key: 'on', label: 'On' },
  { key: 'off', label: 'Off' },
]

const current = computed<Seg>(() => {
  if (props.value === true || props.value === 'on') return 'on'
  if (props.value === false || props.value === 'off') return 'off'
  return 'default'
})

function pick(seg: Seg) {
  emit('update:value', seg === 'default' ? undefined : seg === 'on')
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <div class="flex w-full overflow-hidden rounded border border-chrome-600">
      <button
        v-for="seg in segments"
        :key="seg.key"
        type="button"
        class="flex-1 px-1.5 py-1 text-center text-[12px] leading-tight transition-colors not-last:border-r not-last:border-chrome-600"
        :class="
          current === seg.key
            ? 'bg-accent-600 font-medium text-white'
            : 'bg-chrome-900 text-chrome-300 hover:bg-chrome-800 hover:text-chrome-200'
        "
        @click="pick(seg.key)"
      >
        {{ seg.label }}
      </button>
    </div>
  </FieldRow>
</template>
