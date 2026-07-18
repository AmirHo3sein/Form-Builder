<script setup lang="ts">
import Tooltip from '@/components/common/Tooltip.vue'

defineProps<{
  label: string
  info?: string
  /** Label above the control (for wide editors) instead of side by side */
  stacked?: boolean
}>()
</script>

<template>
  <div :class="stacked ? 'flex flex-col gap-1.5' : 'flex items-center gap-2'">
    <div
      class="flex min-w-0 items-center gap-1"
      :class="stacked ? '' : 'w-[110px] shrink-0'"
    >
      <span class="truncate text-[13px] leading-tight text-chrome-300">{{ label }}</span>
      <Tooltip v-if="info" :text="info">
        <span tabindex="0" class="shrink-0 cursor-help text-chrome-400 hover:text-chrome-300">
          <svg viewBox="0 0 16 16" class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="1.4">
            <circle cx="8" cy="8" r="6.4" />
            <path d="M8 7.4v3.4" stroke-linecap="round" />
            <circle cx="8" cy="5" r="0.4" fill="currentColor" stroke="none" />
          </svg>
        </span>
      </Tooltip>
    </div>
    <div :class="stacked ? 'w-full' : 'min-w-0 flex-1'">
      <slot />
    </div>
  </div>
</template>
