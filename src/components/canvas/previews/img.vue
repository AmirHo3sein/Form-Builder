<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement } from '@/types'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const src = computed(() => String(props.element.schema.src ?? '').trim())
const alt = computed(() => String(props.element.schema.alt ?? ''))
const title = computed(() => {
  const t = props.element.schema.title
  return t ? String(t) : undefined
})
const align = computed(() => String(props.element.schema.align ?? 'left'))

const wrapperStyle = computed(() => ({
  textAlign: align.value as 'left' | 'center' | 'right',
}))

const imgStyle = computed(() => {
  const style: Record<string, string> = {
    display: 'inline-block',
    maxWidth: '100%',
  }
  const w = props.element.schema.width
  const h = props.element.schema.height
  if (w) style.width = String(w)
  if (h) style.height = String(h)
  return style
})
</script>

<template>
  <div :style="wrapperStyle">
    <img v-if="src" :src="src" :alt="alt" :title="title" :style="imgStyle" />
    <div
      v-else
      class="flex h-24 w-40 max-w-full items-center justify-center rounded border border-dashed"
      :style="{
        display: 'inline-flex',
        background: 'var(--vf-gray-100)',
        borderColor: 'var(--vf-gray-300)',
      }"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        class="h-8 w-8"
        :style="{ color: 'var(--vf-gray-400)' }"
      >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="m3.5 18 5-5 4 4 3.5-3.5 4.5 4.5" />
      </svg>
    </div>
  </div>
</template>
