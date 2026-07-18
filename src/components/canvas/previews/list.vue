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
const template = computed<BuilderElement | undefined>(() => children.value[0])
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

const rows = computed<unknown[]>(() => (Array.isArray(props.value) ? props.value : []))
const canAdd = computed(() => rows.value.length < max.value)
const canRemove = computed(() => rows.value.length > min.value)

function defaultRow(): unknown {
  const t = template.value
  if (t && t.schema.default !== undefined) {
    return JSON.parse(JSON.stringify(t.schema.default))
  }
  return null
}

function addRow() {
  if (!props.live || !template.value || !canAdd.value) return
  emit('update:value', [...rows.value, defaultRow()])
}

function removeRow(i: number) {
  if (!canRemove.value) return
  const next = [...rows.value]
  next.splice(i, 1)
  emit('update:value', next)
}

function rowData(i: number): Record<string, unknown> {
  const t = template.value
  return t ? { [t.name]: rows.value[i] } : {}
}

function onRowUpdate(i: number) {
  return (_name: string, v: unknown) => {
    const next = [...rows.value]
    next[i] = v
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

    <!-- Editor mode: child template once + inert add link -->
    <template v-if="!live">
      <div
        v-if="children.length === 0"
        class="rounded-md border border-dashed px-3 py-6 text-center text-[13px]"
        :style="{ borderColor: 'var(--vf-gray-300)', color: 'var(--vf-color-muted)' }"
      >
        Drop an element here — it becomes the repeatable item
      </div>
      <FormRenderer
        v-else
        :elements="children"
        :live="false"
        :data="data ?? {}"
        :errors="allErrors ?? {}"
      />
      <button
        type="button"
        class="mt-2 cursor-default text-[14px] font-medium"
        tabindex="-1"
        :style="{ color: 'var(--vf-primary)' }"
      >{{ addText }}</button>
    </template>

    <!-- Live mode: array value rows -->
    <template v-else>
      <div
        v-for="(_, i) in rows"
        :key="i"
        class="mb-2 flex items-start gap-2"
      >
        <span
          v-if="sortable"
          class="mt-2.5 shrink-0 cursor-grab"
          :style="{ color: 'var(--vf-gray-400)' }"
          title="Drag to reorder"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" class="h-4 w-4">
            <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
            <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
            <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
          </svg>
        </span>
        <div class="min-w-0 flex-1">
          <FormRenderer
            :elements="template ? [template] : []"
            :live="true"
            :data="rowData(i)"
            :errors="{}"
            @update="onRowUpdate(i)"
          />
        </div>
        <button
          v-if="canRemove"
          type="button"
          class="mt-1.5 shrink-0 rounded px-1 text-[18px] leading-none transition-colors"
          :style="{ color: 'var(--vf-gray-400)' }"
          aria-label="Remove item"
          @mouseenter="($event.target as HTMLElement).style.color = 'var(--vf-danger)'"
          @mouseleave="($event.target as HTMLElement).style.color = 'var(--vf-gray-400)'"
          @click="removeRow(i)"
        >&times;</button>
      </div>

      <button
        v-if="template && canAdd"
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
