<script setup lang="ts">
import { computed } from 'vue'
import Tooltip from '@/components/common/Tooltip.vue'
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
  isRequired,
} = useFieldPreview(props)

/** Also serves email / number / password / url previews (they delegate here) */
const inputType = computed(() => {
  const t = s.value.inputType
  return typeof t === 'string' && t ? t : 'text'
})

const text = computed(() => {
  const v = current.value
  return typeof v === 'string' || typeof v === 'number' ? String(v) : ''
})

const rowStyles = computed(() => rowStyle(disabled.value))

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  if (inputType.value === 'number') {
    emit('update:value', raw === '' ? null : Number(raw))
  } else {
    emit('update:value', raw)
  }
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
      <span>{{ label }}<span v-if="isRequired" class="ml-0.5" style="color: var(--vf-danger)">*</span></span>
      <Tooltip v-if="info" :text="info">
        <span
          class="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full text-[9px] font-bold"
          style="background: var(--vf-bg-passive); color: var(--vf-color-muted)"
          >?</span
        >
      </Tooltip>
    </label>

    <div :class="fieldBodyClass(labelPosition)">
      <div v-if="before" :style="mutedStyle">{{ before }}</div>
      <div v-if="between" :style="mutedStyle">{{ between }}</div>

      <div class="vf-row flex items-stretch overflow-hidden" :style="rowStyles">
        <span v-if="addonBefore" class="flex shrink-0 items-center px-2.5" :style="addonStyle">
          {{ addonBefore }}
        </span>
        <input
          :type="inputType"
          class="w-full min-w-0 flex-1 bg-transparent outline-none"
          :style="controlStyle"
          :placeholder="placeholder || undefined"
          :value="text"
          :readonly="readonly"
          :disabled="disabled"
          :id="typeof s.id === 'string' ? s.id : undefined"
          :autocomplete="typeof s.autocomplete === 'string' ? s.autocomplete : undefined"
          :tabindex="live ? undefined : -1"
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
