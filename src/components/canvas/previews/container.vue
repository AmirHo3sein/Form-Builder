<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import type { BuilderElement } from '@/types'

const FormRenderer = defineAsyncComponent(() => import('../FormRenderer.vue'))

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
  data?: Record<string, unknown>
  allErrors?: Record<string, string[]>
}>()

const emit = defineEmits<{
  (e: 'update:value', value: unknown): void
  (e: 'update', name: string, value: unknown): void
}>()

const children = computed(() => props.element.children ?? [])
const label = computed(() => String(props.element.schema.label ?? '').trim())
const description = computed(() => String(props.element.schema.description ?? '').trim())

function onChildUpdate(name: string, value: unknown) {
  emit('update', name, value)
}
</script>

<template>
  <div>
    <div
      v-if="label"
      class="mb-1 text-[11px] font-bold uppercase tracking-wider"
      :style="{ color: 'var(--vf-color-muted)' }"
    >{{ label }}</div>
    <div
      v-if="description"
      class="mb-2 text-[13px]"
      :style="{ color: 'var(--vf-color-muted)' }"
    >{{ description }}</div>

    <div
      v-if="!live && children.length === 0"
      class="rounded-md border border-dashed px-3 py-6 text-center text-[13px]"
      :style="{ borderColor: 'var(--vf-gray-300)', color: 'var(--vf-color-muted)' }"
    >
      Drop elements here
    </div>
    <FormRenderer
      v-else
      :elements="children"
      :live="live"
      :data="data ?? {}"
      :errors="allErrors ?? {}"
      @update="onChildUpdate"
    />
  </div>
</template>
