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
  <blockquote
    class="italic"
    :style="{
      fontSize: 'var(--vf-font-size)',
      lineHeight: 'var(--vf-line-height)',
      color: 'var(--vf-color-input)',
      borderLeft: '3px solid var(--vf-border-color-blockquote, var(--vf-gray-300))',
      paddingLeft: 'var(--vf-px-blockquote, 0.75rem)',
      paddingRight: 'var(--vf-px-blockquote, 0.75rem)',
    }"
  >{{ content }}</blockquote>
</template>
