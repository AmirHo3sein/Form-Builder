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
  s,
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

const rows = computed(() => {
  const r = s.value.rows
  return typeof r === 'number' && r >= 1 ? Math.floor(r) : 3
})
const autogrow = computed(() => s.value.autogrow === true)

const text = computed(() => {
  const v = current.value
  return typeof v === 'string' || typeof v === 'number' ? String(v) : ''
})

const rowStyles = computed(() => rowStyle(disabled.value))

function onInput(e: Event) {
  const t = e.target as HTMLTextAreaElement
  if (autogrow.value) {
    t.style.height = 'auto'
    t.style.height = `${t.scrollHeight}px`
  }
  emit('update:value', t.value)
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
        <span v-if="addonBefore" class="flex shrink-0 items-start px-2.5 pt-2" :style="addonStyle">
          {{ addonBefore }}
        </span>
        <textarea
          class="block w-full min-w-0 flex-1 bg-transparent outline-none"
          :class="autogrow ? 'resize-none overflow-hidden' : 'resize-y'"
          :style="controlStyle"
          :rows="rows"
          :placeholder="placeholder || undefined"
          :value="text"
          :readonly="readonly"
          :disabled="disabled"
          :tabindex="live ? undefined : -1"
          @input="onInput"
        />
        <span v-if="addonAfter" class="flex shrink-0 items-start px-2.5 pt-2" :style="addonStyle">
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
textarea::placeholder {
  color: var(--vf-color-placeholder);
}
</style>
