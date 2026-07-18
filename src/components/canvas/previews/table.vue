<script setup lang="ts">
/**
 * Matrix table preview — same rendering as `matrix`, with the cell input
 * fixed to text (`schema.inputType === 'text'`), giving a spreadsheet look.
 */
import type { BuilderElement } from '@/types'
import Matrix from './matrix.vue'

defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()
</script>

<template>
  <Matrix
    :element="element"
    :live="live"
    :value="value"
    :errors="errors"
    @update:value="emit('update:value', $event)"
  />
</template>
