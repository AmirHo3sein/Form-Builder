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
  <div
    :style="{ height: (element.schema.height as string) || '2rem' }"
    :class="[
      'w-full',
      !live && 'flex items-center justify-center border border-dashed border-chrome-300/40 text-[10px] tracking-wide text-chrome-400/60 uppercase',
    ]"
  >
    <span v-if="!live">Spacer</span>
  </div>
</template>
