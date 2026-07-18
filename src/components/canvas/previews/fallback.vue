<script setup lang="ts">
import type { PreviewProps } from './_shared'

// Rendered when no preview component exists for an element type.
defineProps<PreviewProps>()
defineEmits<{ (e: 'update:value', value: unknown): void }>()
</script>

<template>
  <div
    class="pointer-events-none rounded border border-dashed px-3 py-3 text-center select-none"
    :style="{
      borderColor: 'var(--vf-gray-300)',
      color: 'var(--vf-color-muted)',
      fontSize: 'var(--vf-font-size-small)',
    }"
  >
    {{ element.type }} (no preview)
  </div>
</template>
