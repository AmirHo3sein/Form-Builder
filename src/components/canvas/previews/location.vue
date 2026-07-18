<script setup lang="ts">
import { computed } from 'vue'
import {
  useFieldPreview,
  rowStyle,
  controlStyle,
  addonStyle,
  mutedStyle,
  labelStyle,
  errorStyle,
  fieldWrapperClass,
  fieldLabelClass,
  fieldBodyClass,
  type PreviewProps,
} from './_shared'

const props = defineProps<PreviewProps>()
const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const {
  label,
  info,
  placeholder,
  description,
  before,
  between,
  after,
  addonBefore,
  addonAfter,
  disabled,
  readonly,
  firstError,
  current,
  labelPosition,
} = useFieldPreview(props)

const text = computed(() => (typeof current.value === 'string' ? current.value : ''))
const rowStyles = computed(() => rowStyle(disabled.value))

function onInput(e: Event) {
  emit('update:value', (e.target as HTMLInputElement).value)
}
</script>

<template>
  <div
    :class="[
      !live && 'pointer-events-none select-none',
      disabled && 'opacity-60',
      fieldWrapperClass(labelPosition),
    ]"
  >
    <label v-if="label" class="flex items-center gap-1.5 font-medium" :class="fieldLabelClass(labelPosition)" :style="labelStyle">
      <span>{{ label }}</span>
      <span
        v-if="info"
        :title="info"
        class="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full text-[9px] font-bold"
        style="background: var(--vf-bg-passive); color: var(--vf-color-muted)"
        >?</span
      >
    </label>

    <div :class="fieldBodyClass(labelPosition)">
      <div v-if="before" :style="mutedStyle">{{ before }}</div>
      <div v-if="between" :style="mutedStyle">{{ between }}</div>

      <div class="vf-row flex items-stretch overflow-hidden" :style="rowStyles">
        <span v-if="addonBefore" class="flex shrink-0 items-center px-2.5" :style="addonStyle">
          {{ addonBefore }}
        </span>
        <span class="flex shrink-0 items-center pl-3" style="color: var(--vf-color-muted)">
          <svg
            viewBox="0 0 24 24"
            class="h-4 w-4"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        </span>
        <input
          type="text"
          class="w-full min-w-0 flex-1 bg-transparent outline-none"
          :style="{ ...controlStyle, paddingLeft: '0.5rem' }"
          :placeholder="placeholder || 'Enter a location'"
          :value="text"
          :readonly="readonly"
          :disabled="disabled"
          :tabindex="live ? undefined : -1"
          autocomplete="off"
          @input="onInput"
        />
        <span v-if="addonAfter" class="flex shrink-0 items-center px-2.5" :style="addonStyle">
          {{ addonAfter }}
        </span>
      </div>

      <div v-if="after" :style="mutedStyle">{{ after }}</div>
      <div v-if="description" :style="mutedStyle">{{ description }}</div>
      <div v-if="firstError" :style="errorStyle">{{ firstError }}</div>
    </div>
  </div>
</template>

<style scoped>
.vf-row:focus-within {
  box-shadow: 0 0 0 var(--vf-ring-width) var(--vf-ring-color);
  border-color: var(--vf-primary) !important;
}
input::placeholder {
  color: var(--vf-color-placeholder);
}
</style>
