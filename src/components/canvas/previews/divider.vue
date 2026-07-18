<script setup lang="ts">
import type { BuilderElement } from '@/types'

defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()
</script>

<template>
  <hr
    class="my-1 border-t"
    :style="{ borderColor: 'var(--vf-border-color-hr, var(--vf-gray-200))' }"
  />
</template>
