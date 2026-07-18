<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'
import { schemaStr } from './_date'

/**
 * Submit button preview (primary style).
 *
 * Live-mode sentinel protocol: clicking a `submits: true` button emits
 * ('update:value', '__submit__') — CanvasArea listens for this sentinel to run
 * validation + submit. A `resets: true` button emits '__reset__' instead.
 */
const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const s = computed(() => props.element.schema)
const str = (k: string) => schemaStr(s.value, k)

const isAnchor = computed(() => s.value.buttonType === 'anchor')
const label = computed(() => str('buttonLabel') || 'Submit')
const disabled = computed(() => s.value.disabled === true)
const full = computed(() => s.value.full === true)

const btnStyle = computed(() => ({
  background: 'var(--vf-bg-btn, var(--vf-primary))',
  color: 'var(--vf-color-on-primary, #ffffff)',
  padding: 'var(--vf-py-btn) var(--vf-px-btn)',
  borderRadius: 'var(--vf-radius-btn)',
  fontSize: 'var(--vf-font-size)',
  lineHeight: 'var(--vf-line-height)',
  letterSpacing: 'var(--vf-letter-spacing)',
}))

function onClick(e: MouseEvent) {
  if (!props.live || disabled.value) {
    e.preventDefault()
    return
  }
  if (s.value.submits === true) emit('update:value', '__submit__')
  else if (s.value.resets === true) emit('update:value', '__reset__')
  if (isAnchor.value && !str('href')) e.preventDefault()
}
</script>

<template>
  <div>
    <div v-if="str('before')" class="mb-1 text-[13px]" style="color: var(--vf-color-muted)">{{ str('before') }}</div>

    <component
      :is="isAnchor ? 'a' : 'button'"
      :type="isAnchor ? undefined : 'button'"
      :href="isAnchor ? str('href') || undefined : undefined"
      :target="isAnchor ? str('target') || undefined : undefined"
      class="inline-flex items-center justify-center text-center font-medium no-underline transition"
      :class="[
        full ? 'w-full' : '',
        disabled ? 'cursor-not-allowed opacity-50' : live ? 'cursor-pointer hover:opacity-90 active:opacity-80' : '',
        !live ? 'pointer-events-none' : '',
      ]"
      :tabindex="live && !disabled ? undefined : -1"
      :style="btnStyle"
      @click="onClick"
    >
      {{ label }}
    </component>

    <div v-if="str('after')" class="mt-1 text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
  </div>
</template>
