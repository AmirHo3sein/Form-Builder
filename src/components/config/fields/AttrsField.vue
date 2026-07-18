<script setup lang="ts">
import { ref, watch } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

interface Row {
  key: string
  value: string
}

/* Local rows so half-typed attribute names (empty keys) survive the
   emit → re-read round-trip. */
const rows = ref<Row[]>(parse(props.value))

function parse(v: unknown): Row[] {
  if (v == null || typeof v !== 'object' || Array.isArray(v)) return []
  return Object.entries(v as Record<string, unknown>).map(([key, val]) => ({
    key,
    value: String(val ?? ''),
  }))
}

function serialize(list: Row[]): Record<string, string> | undefined {
  const out: Record<string, string> = {}
  for (const row of list) {
    const key = row.key.trim()
    if (key) out[key] = row.value
  }
  return Object.keys(out).length ? out : undefined
}

watch(
  () => props.value,
  (v) => {
    if (JSON.stringify(v ?? null) !== JSON.stringify(serialize(rows.value) ?? null)) {
      rows.value = parse(v)
    }
  },
  { deep: true },
)

function commit() {
  emit('update:value', serialize(rows.value))
}

function add() {
  rows.value.push({ key: '', value: '' })
}

function remove(index: number) {
  rows.value.splice(index, 1)
  commit()
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info" stacked>
    <div class="space-y-1">
      <div
        v-if="rows.length"
        class="flex gap-1.5 pr-5 text-[10px] tracking-wide text-chrome-400 uppercase"
      >
        <span class="flex-1">Attribute</span>
        <span class="flex-1">Value</span>
      </div>

      <div v-for="(row, i) in rows" :key="i" class="flex items-center gap-1">
        <input
          v-model="row.key"
          type="text"
          class="w-0 flex-1 rounded border border-chrome-600 bg-chrome-900 px-2 py-1 font-mono text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
          placeholder="name"
          spellcheck="false"
          @input="commit"
        />
        <input
          v-model="row.value"
          type="text"
          class="w-0 flex-1 rounded border border-chrome-600 bg-chrome-900 px-2 py-1 font-mono text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
          placeholder="value"
          spellcheck="false"
          @input="commit"
        />
        <button
          type="button"
          class="shrink-0 rounded px-1 text-[14px] leading-none text-chrome-400 hover:text-red-400"
          title="Remove attribute"
          @click="remove(i)"
        >
          &times;
        </button>
      </div>

      <p v-if="!rows.length" class="py-0.5 text-[12px] text-chrome-400 italic">No attributes yet</p>

      <button
        type="button"
        class="mt-0.5 text-[12px] font-medium text-accent-500 hover:text-accent-400"
        @click="add"
      >
        + Add attribute
      </button>
    </div>
  </FieldRow>
</template>
