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
  <h1
    class="font-bold"
    :style="{
      fontSize: 'var(--vf-font-size-h1, 2.125rem)',
      lineHeight: '1.2',
      color: 'var(--vf-color-input)',
      letterSpacing: 'var(--vf-letter-spacing, 0px)',
    }"
  >{{ content }}</h1>
</template>
