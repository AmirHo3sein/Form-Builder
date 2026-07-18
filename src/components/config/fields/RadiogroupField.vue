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

function pick(v: string | number | boolean) {
  emit('update:value', v === '' ? undefined : v)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <div class="flex w-full overflow-hidden rounded border border-chrome-600">
      <button
        v-for="opt in field.options ?? []"
        :key="String(opt.value)"
        type="button"
        class="flex-1 px-1.5 py-1 text-center text-[12px] leading-tight transition-colors not-last:border-r not-last:border-chrome-600"
        :class="
          current === String(opt.value)
            ? 'bg-accent-600 font-medium text-white'
            : 'bg-chrome-900 text-chrome-300 hover:bg-chrome-800 hover:text-chrome-200'
        "
        @click="pick(opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>
  </FieldRow>
</template>
