<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import { getElementDefinition, hasElementDefinition } from '@/registry'
import { getPath } from '@/logic/paths'
import FieldRow from './FieldRow.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

const on = computed(() => props.value === true)

/**
 * Off-state value. To keep schemas clean we emit `undefined` (removes the key)
 * instead of `false` — except when "off" is semantically different from
 * "absent": the `submit` option (Vueform defaults to true) and any key the
 * element's defaultSchema explicitly sets to `true` (e.g. select `native`,
 * submit button `submits`), where an explicit `false` is required to override.
 */
const offValue = computed<false | undefined>(() => {
  if (props.field.key === 'submit') return false
  if (props.element && hasElementDefinition(props.element.type)) {
    const def = getElementDefinition(props.element.type)
    if (getPath(def.defaultSchema, props.field.key) === true) return false
  }
  return undefined
})

function toggle() {
  emit('update:value', on.value ? offValue.value : true)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <button
      type="button"
      role="switch"
      :aria-checked="on"
      class="relative block h-[18px] w-[34px] rounded-full transition-colors duration-150"
      :class="on ? 'bg-accent-600' : 'bg-chrome-600 hover:bg-chrome-400/60'"
      @click="toggle"
    >
      <span
        class="absolute top-[2px] left-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform duration-150"
        :class="on ? 'translate-x-4' : ''"
      />
    </button>
  </FieldRow>
</template>
