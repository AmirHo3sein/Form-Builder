<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

interface ItemRow {
  value: string
  label: string
}

/** Accepts string[], {value,label}[] or a plain value→label map. */
const rows = computed<ItemRow[]>(() => {
  const v = props.value
  if (Array.isArray(v)) {
    return v.map((it) => {
      if (it != null && typeof it === 'object') {
        const o = it as Record<string, unknown>
        return { value: String(o.value ?? ''), label: String(o.label ?? '') }
      }
      return { value: String(it), label: String(it) }
    })
  }
  if (v != null && typeof v === 'object') {
    return Object.entries(v as Record<string, unknown>).map(([value, label]) => ({
      value,
      label: String(label),
    }))
  }
  return []
})

/**
 * Normalize on write: when every value equals its label store a plain
 * string[]; otherwise store {value,label}[] objects. Empty list → undefined.
 */
function commit(next: ItemRow[]) {
  if (next.length === 0) {
    emit('update:value', undefined)
    return
  }
  const simple = next.every((r) => r.value === r.label)
  emit(
    'update:value',
    simple ? next.map((r) => r.value) : next.map((r) => ({ value: r.value, label: r.label })),
  )
}

function update(index: number, patch: Partial<ItemRow>) {
  commit(rows.value.map((r, i) => (i === index ? { ...r, ...patch } : r)))
}

function remove(index: number) {
  commit(rows.value.filter((_, i) => i !== index))
}

function add() {
  const n = rows.value.length + 1
  commit([...rows.value, { value: `Option ${n}`, label: `Option ${n}` }])
}

/* -- drag to reorder -------------------------------------------------- */

const dragIndex = ref<number | null>(null)
const overIndex = ref<number | null>(null)

function onDrop(index: number) {
  const from = dragIndex.value
  dragIndex.value = null
  overIndex.value = null
  if (from == null || from === index) return
  const next = [...rows.value]
  const moved = next.splice(from, 1)[0]!
  next.splice(index, 0, moved)
  commit(next)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info" stacked>
    <div class="space-y-1">
      <div
        v-if="rows.length"
        class="flex gap-1.5 pr-10 pl-5 text-[10px] tracking-wide text-chrome-400 uppercase"
      >
        <span class="flex-1">Value</span>
        <span class="flex-1">Label</span>
      </div>

      <div
        v-for="(row, i) in rows"
        :key="i"
        class="flex items-center gap-1 rounded"
        :class="overIndex === i && dragIndex !== null && dragIndex !== i ? 'ring-1 ring-accent-500' : ''"
        draggable="true"
        @dragstart.stop="dragIndex = i"
        @dragover.prevent.stop="overIndex = i"
        @dragleave="overIndex === i && (overIndex = null)"
        @drop.prevent.stop="onDrop(i)"
        @dragend="((dragIndex = null), (overIndex = null))"
      >
        <span class="cursor-grab text-chrome-400 hover:text-chrome-300 active:cursor-grabbing" title="Drag to reorder">
          <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="currentColor">
            <circle cx="5.5" cy="4" r="1.2" /><circle cx="10.5" cy="4" r="1.2" />
            <circle cx="5.5" cy="8" r="1.2" /><circle cx="10.5" cy="8" r="1.2" />
            <circle cx="5.5" cy="12" r="1.2" /><circle cx="10.5" cy="12" r="1.2" />
          </svg>
        </span>
        <input
          type="text"
          class="w-0 flex-1 rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
          :value="row.value"
          placeholder="value"
          spellcheck="false"
          @input="update(i, { value: ($event.target as HTMLInputElement).value })"
        />
        <input
          type="text"
          class="w-0 flex-1 rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
          :value="row.label"
          placeholder="label"
          spellcheck="false"
          @input="update(i, { label: ($event.target as HTMLInputElement).value })"
        />
        <button
          type="button"
          class="shrink-0 rounded px-1 text-[14px] leading-none text-chrome-400 hover:text-red-400"
          title="Remove option"
          @click="remove(i)"
        >
          &times;
        </button>
      </div>

      <p v-if="!rows.length" class="py-1 text-[12px] text-chrome-400 italic">No options yet</p>

      <button
        type="button"
        class="mt-0.5 text-[12px] font-medium text-accent-500 hover:text-accent-400"
        @click="add"
      >
        + Add option
      </button>
    </div>
  </FieldRow>
</template>
