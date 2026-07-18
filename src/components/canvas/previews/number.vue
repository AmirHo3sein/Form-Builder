<script setup lang="ts">
import TextPreview from './text.vue'
import type { PreviewProps } from './_shared'

// Same layout as the text preview; schema.inputType === 'number' makes it a
// number input and coerces the emitted value to a number.
defineProps<PreviewProps>()
const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()
</script>

<template>
  <TextPreview
    :element="element"
    :live="live"
    :value="value"
    :errors="errors"
    @update:value="emit('update:value', $event)"
  />
</template>
