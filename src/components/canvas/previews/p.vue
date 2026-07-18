<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const content = computed(() => String(props.element.schema.content ?? ''))
</script>

<template>
  <p
    :style="{
      fontSize: 'var(--vf-font-size)',
      lineHeight: 'var(--vf-line-height)',
      color: 'var(--vf-color-input)',
      letterSpacing: 'var(--vf-letter-spacing, 0px)',
    }"
  >{{ content }}</p>
</template>
