<script setup lang="ts">
import { computed } from 'vue'
import {
  useFieldPreview,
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
  description,
  before,
  between,
  after,
  disabled,
  firstError,
  current,
  labelPosition,
} = useFieldPreview(props)

const checked = computed(() => current.value === true)

function toggle() {
  if (!props.live || disabled.value) return
  emit('update:value', !checked.value)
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

      <div
        class="flex w-full max-w-[304px] items-center gap-3 rounded border px-3 py-3 shadow-sm"
        :class="live && !disabled ? 'cursor-pointer' : ''"
        :style="{ background: 'var(--vf-gray-50)', borderColor: 'var(--vf-gray-300)' }"
        role="checkbox"
        :aria-checked="checked"
        :tabindex="live ? 0 : -1"
        @click="toggle"
        @keydown.space.prevent="toggle"
      >
        <span
          class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border-2"
          :style="{
            background: 'var(--vf-bg-input)',
            borderColor: checked ? 'var(--vf-success)' : 'var(--vf-gray-400)',
          }"
        >
          <svg
            v-if="checked"
            viewBox="0 0 16 16"
            class="h-4 w-4"
            fill="none"
            stroke="var(--vf-success)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 8.5 6.5 12 13 4.5" />
          </svg>
        </span>
        <span :style="{ fontSize: '0.875rem', color: 'var(--vf-color-input)' }">
          I'm not a robot
        </span>
        <span class="ml-auto flex shrink-0 flex-col items-center gap-0.5">
          <svg
            viewBox="0 0 24 24"
            class="h-6 w-6"
            fill="none"
            :stroke="checked ? 'var(--vf-primary)' : 'var(--vf-gray-400)'"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          <span class="text-[9px] leading-none" style="color: var(--vf-color-muted)">captcha</span>
        </span>
      </div>

      <div v-if="after" :style="mutedStyle">{{ after }}</div>
      <div v-if="description" :style="mutedStyle">{{ description }}</div>
      <div v-if="firstError" :style="errorStyle">{{ firstError }}</div>
    </div>
  </div>
</template>
