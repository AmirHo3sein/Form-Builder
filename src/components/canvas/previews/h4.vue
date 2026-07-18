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
  <h4
    class="font-bold"
    :style="{
      fontSize: 'var(--vf-font-size-h4, 1.25rem)',
      lineHeight: '1.35',
      color: 'var(--vf-color-input)',
      letterSpacing: 'var(--vf-letter-spacing, 0px)',
    }"
  >{{ content }}</h4>
</template>
