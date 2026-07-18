<script setup lang="ts">
import { computed } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

/**
 * Dedicated "Min length" number input. Reads/writes the 'min:N' rule inside
 * schema.rules (encoded as a plain string rule, not a standalone schema key) —
 * shares `field.key === 'rules'` with MaxLengthField and RulesField; each only
 * touches its own slice of the array on user interaction.
 */
const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

function toArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string') return v.split('|').map((s) => s.trim()).filter(Boolean)
  return []
}

function nameOf(rule: string): string {
  return rule.split(':')[0]!
}

const current = computed(() => {
  const rule = toArray(props.value).find((r) => nameOf(r) === 'min')
  if (!rule) return ''
  const i = rule.indexOf(':')
  return i === -1 ? '' : rule.slice(i + 1)
})

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value.trim()
  const rules = toArray(props.value)
  const idx = rules.findIndex((r) => nameOf(r) === 'min')

  if (raw === '') {
    if (idx === -1) return
    const next = rules.filter((_, i) => i !== idx)
    emit('update:value', next.length ? next : undefined)
    return
  }

  const n = Number(raw)
  if (Number.isNaN(n)) return
  const next = [...rules]
  if (idx === -1) next.push(`min:${n}`)
  else next[idx] = `min:${n}`
  emit('update:value', next)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info">
    <input
      type="number"
      min="0"
      class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[13px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
      :value="current"
      @input="onInput"
    />
  </FieldRow>
</template>
