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
const addText = computed(() => String(props.element.schema.addText ?? '+ Add item'))
const sortable = computed(() => Boolean(props.element.schema.sort))
const firstError = computed(() => props.errors?.[0])

const min = computed(() => {
  const n = Number(props.element.schema.min)
  return Number.isFinite(n) && n >= 0 ? n : 0
})
const max = computed(() => {
  const n = Number(props.element.schema.max)
  return Number.isFinite(n) && n >= 0 ? n : Infinity
})

const rows = computed<Record<string, unknown>[]>(() =>
  Array.isArray(props.value)
    ? (props.value as unknown[]).map((r) =>
        r && typeof r === 'object' ? (r as Record<string, unknown>) : {},
      )
    : [],
)
const canAdd = computed(() => rows.value.length < max.value)
const canRemove = computed(() => rows.value.length > min.value)

function defaultRow(): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  for (const child of children.value) {
    if (child.schema.default !== undefined) {
      row[child.name] = JSON.parse(JSON.stringify(child.schema.default))
    }
  }
  return row
}

function addRow() {
  if (!props.live || children.value.length === 0 || !canAdd.value) return
  emit('update:value', [...rows.value, defaultRow()])
}

function removeRow(i: number) {
  if (!canRemove.value) return
  const next = [...rows.value]
  next.splice(i, 1)
  emit('update:value', next)
}

function onRowUpdate(i: number) {
  return (name: string, v: unknown) => {
    const next = rows.value.map((r) => ({ ...r }))
    next[i][name] = v
    emit('update:value', next)
  }
}
</script>

<template>
  <div>
    <div
      v-if="label"
      class="mb-1 text-[14px] font-medium"
      :style="{ color: 'var(--vf-color-input)' }"
    >{{ label }}</div>
    <div
      v-if="description"
      class="mb-2 text-[13px]"
      :style="{ color: 'var(--vf-color-muted)' }"
    >{{ description }}</div>

    <!-- Editor mode: object template once + inert add link -->
    <template v-if="!live">
      <div
        v-if="children.length === 0"
        class="rounded-md border border-dashed px-3 py-6 text-center text-[13px]"
        :style="{ borderColor: 'var(--vf-gray-300)', color: 'var(--vf-color-muted)' }"
      >
        Drop elements here — they repeat together as an object
      </div>
      <div
        v-else
        class="rounded-md border p-3"
        :style="{ borderColor: 'var(--vf-gray-200)' }"
      >
        <FormRenderer
          :elements="children"
          :live="false"
          :data="data ?? {}"
          :errors="allErrors ?? {}"
        />
      </div>
      <button
        type="button"
        class="mt-2 cursor-default text-[14px] font-medium"
        tabindex="-1"
        :style="{ color: 'var(--vf-primary)' }"
      >{{ addText }}</button>
    </template>

    <!-- Live mode: object rows -->
    <template v-else>
      <div
        v-for="(row, i) in rows"
        :key="i"
        class="relative mb-2 rounded-md border p-3"
        :style="{ borderColor: 'var(--vf-gray-200)' }"
      >
        <span
          v-if="sortable"
          class="absolute left-1 top-3 cursor-grab"
          :style="{ color: 'var(--vf-gray-400)' }"
          title="Drag to reorder"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" class="h-4 w-4">
            <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
            <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
            <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
          </svg>
        </span>
        <button
          v-if="canRemove"
          type="button"
          class="absolute right-1.5 top-1.5 rounded px-1 text-[18px] leading-none"
          :style="{ color: 'var(--vf-gray-400)' }"
          aria-label="Remove item"
          @mouseenter="($event.target as HTMLElement).style.color = 'var(--vf-danger)'"
          @mouseleave="($event.target as HTMLElement).style.color = 'var(--vf-gray-400)'"
          @click="removeRow(i)"
        >&times;</button>
        <div :class="{ 'pl-4': sortable, 'pr-4': canRemove }">
          <FormRenderer
            :elements="children"
            :live="true"
            :data="row"
            :errors="{}"
            @update="onRowUpdate(i)"
          />
        </div>
      </div>

      <button
        v-if="children.length > 0 && canAdd"
        type="button"
        class="text-[14px] font-medium hover:underline"
        :style="{ color: 'var(--vf-primary)' }"
        @click="addRow"
      >{{ addText }}</button>

      <div
        v-if="firstError"
        class="mt-1 text-[13px]"
        :style="{ color: 'var(--vf-danger)' }"
      >{{ firstError }}</div>
    </template>
  </div>
</template>
