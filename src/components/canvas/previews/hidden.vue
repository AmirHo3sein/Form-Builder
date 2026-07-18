<script setup lang="ts">
import type { PreviewProps } from './_shared'

// Hidden input: visible placeholder row in editor mode, renders nothing live.
defineProps<PreviewProps>()
defineEmits<{ (e: 'update:value', value: unknown): void }>()
</script>

<template>
  <div
    v-if="!live"
    class="pointer-events-none flex items-center gap-2 rounded border border-dashed px-3 py-2 select-none"
    :style="{
      borderColor: 'var(--vf-gray-300)',
      background: 'var(--vf-gray-50)',
      color: 'var(--vf-color-muted)',
      fontSize: 'var(--vf-font-size-small)',
    }"
  >
    <svg
      viewBox="0 0 24 24"
      class="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
    <span>
      Hidden: <span class="font-mono">{{ element.name }}</span>
    </span>
  </div>
</template>
