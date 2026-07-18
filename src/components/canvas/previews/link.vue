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
const href = computed(() => String(props.element.schema.href ?? '') || '#')
const target = computed(() => String(props.element.schema.target ?? '_blank'))
</script>

<template>
  <a
    :href="href"
    :target="target"
    rel="noopener noreferrer"
    class="underline underline-offset-2"
    :class="{ 'pointer-events-none': !live }"
    :tabindex="live ? undefined : -1"
    :style="{
      fontSize: 'var(--vf-font-size)',
      lineHeight: 'var(--vf-line-height)',
      color: 'var(--vf-primary)',
    }"
  >{{ content }}</a>
</template>
