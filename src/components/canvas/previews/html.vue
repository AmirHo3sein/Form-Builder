<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

/** Lightly sanitized: script blocks and stray script tags stripped before render. */
const sanitized = computed(() =>
  String(props.element.schema.content ?? '')
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<\/?script[^>]*>/gi, ''),
)
</script>

<template>
  <div
    :style="{
      fontSize: 'var(--vf-font-size)',
      lineHeight: 'var(--vf-line-height)',
      color: 'var(--vf-color-input)',
    }"
    v-html="sanitized"
  />
</template>
