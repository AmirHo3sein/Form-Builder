<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { toValueArray } from './_items'
import { useDataSourceItems, filterItems, limitItems } from './_selectCore'
import { fieldWrapperClass, fieldLabelClass, fieldBodyClass, isRequiredSchema } from './_shared'
import Tooltip from '@/components/common/Tooltip.vue'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const builder = useBuilderStore()
const s = computed(() => props.element.schema)

const label = computed(() => {
  const l = s.value.label as string | undefined
  if (l) return l
  return builder.settings.forceLabels === 'on' ? props.element.name : ''
})
const info = computed(() => (s.value.info as string) || '')
const description = computed(() => (s.value.description as string) || '')
const placeholder = computed(() => (s.value.placeholder as string) || '')
const disabled = computed(() => !!s.value.disabled)
const firstError = computed(() => props.errors?.[0])
const canCreate = computed(() => !!s.value.create)
const strictSearch = computed(() => !!s.value.strictSearch)
const optionLimit = computed(() => s.value.optionLimit)
const noOptionsText = computed(() => (s.value.noOptionsText as string) || 'No options')
const noResultsText = computed(() => (s.value.noResultsText as string) || 'No results found')
const labelPosition = computed(() => (s.value.labelPosition === 'left' ? 'left' : 'top'))
const isRequired = computed(() => isRequiredSchema(s.value))

const { items, itemsLoading, itemsError } = useDataSourceItems(s)
const selected = computed(() => toValueArray(props.live ? props.value : s.value.default))

function labelFor(value: string) {
  return items.value.find((i) => i.value === value)?.label ?? value
}

/* --- dropdown / input state --- */
const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const open = ref(false)
const query = ref('')

const available = computed(() => items.value.filter((i) => !selected.value.includes(i.value)))
const filtered = computed(() => limitItems(filterItems(available.value, query.value, strictSearch.value), optionLimit.value))

function focusInput() {
  if (!props.live || disabled.value) return
  open.value = true
  requestAnimationFrame(() => input.value?.focus())
}

function add(value: string) {
  if (selected.value.includes(value)) return
  emit('update:value', [...selected.value, value])
  query.value = ''
  input.value?.focus()
}

function remove(value: string) {
  emit('update:value', selected.value.filter((v) => v !== value))
}

function onEnter() {
  const q = query.value.trim()
  if (q && canCreate.value) {
    const existing = items.value.find((i) => i.label.toLowerCase() === q.toLowerCase())
    add(existing ? existing.value : q)
  } else if (filtered.value.length) {
    add(filtered.value[0]!.value)
  }
}

function onBackspace() {
  if (!query.value && selected.value.length) {
    remove(selected.value[selected.value.length - 1]!)
  }
}

function onDocPointerDown(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) {
    open.value = false
    query.value = ''
  }
}

onMounted(() => document.addEventListener('mousedown', onDocPointerDown))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocPointerDown))

const controlStyle = computed(() => ({
  background: disabled.value ? 'var(--vf-bg-disabled)' : 'var(--vf-bg-input)',
  border: 'var(--vf-border-width-input) solid var(--vf-border-color-input)',
  borderRadius: 'var(--vf-radius-input)',
  padding: 'calc(var(--vf-py-input) / 2) calc(var(--vf-px-input) / 2)',
  minHeight: 'var(--vf-min-height-input)',
}))

const tagStyle = {
  background: 'var(--vf-bg-tag, var(--vf-primary))',
  color: 'var(--vf-color-on-primary)',
  borderRadius: 'var(--vf-radius-tag)',
  fontSize: 'var(--vf-font-size-small)',
}
</script>

<template>
  <div ref="root" :class="[{ 'opacity-60': disabled }, fieldWrapperClass(labelPosition)]">
    <label
      v-if="label"
      class="flex items-center gap-1.5 font-medium"
      :class="fieldLabelClass(labelPosition)"
      style="font-size: 0.875rem; color: var(--vf-color-input)"
    >
      <span>{{ label }}<span v-if="isRequired" class="ml-0.5" style="color: var(--vf-danger)">*</span></span>
      <Tooltip v-if="info" :text="info">
        <span
          class="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full text-[9px] font-bold"
          style="background: var(--vf-bg-passive); color: var(--vf-color-muted)"
          >?</span
        >
      </Tooltip>
    </label>

    <div :class="fieldBodyClass(labelPosition)">
    <div v-if="s.between" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.between }}</div>
    <div v-if="s.before" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.before }}</div>

    <div class="relative">
      <div
        class="flex w-full flex-wrap items-center gap-1"
        :class="[!live || disabled ? 'pointer-events-none' : 'cursor-text']"
        :style="controlStyle"
        @click="focusInput"
      >
        <span
          v-for="value in selected"
          :key="value"
          class="inline-flex items-center gap-1 py-0.5 pl-2"
          :class="live ? 'pr-1' : 'pr-2'"
          :style="tagStyle"
        >
          <span class="max-w-40 truncate leading-5">{{ labelFor(value) }}</span>
          <button
            v-if="live"
            type="button"
            class="inline-flex h-4 w-4 items-center justify-center rounded-sm leading-none opacity-70 transition-opacity hover:opacity-100"
            :style="{ color: 'var(--vf-color-on-primary)' }"
            aria-label="Remove tag"
            @click.stop="remove(value)"
          >
            <svg viewBox="0 0 12 12" class="h-2.5 w-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M2 2l8 8M10 2l-8 8" />
            </svg>
          </button>
        </span>

        <input
          v-if="live && !disabled"
          ref="input"
          v-model="query"
          type="text"
          class="min-w-16 flex-1 bg-transparent outline-none"
          :style="{
            color: 'var(--vf-color-input)',
            fontSize: 'var(--vf-font-size)',
            lineHeight: 'var(--vf-line-height)',
            padding: '0 0.25rem',
          }"
          :placeholder="selected.length ? '' : placeholder || 'Select or add tags'"
          @focus="open = true"
          @input="open = true"
          @keydown.enter.prevent="onEnter"
          @keydown.backspace="onBackspace"
        />
        <span
          v-else-if="!selected.length"
          class="px-1"
          :style="{ color: 'var(--vf-color-placeholder)', fontSize: 'var(--vf-font-size)', lineHeight: 'var(--vf-line-height)' }"
        >
          {{ placeholder || 'Select or add tags' }}
        </span>
      </div>

      <div
        v-if="live && open && (filtered.length || query.trim())"
        class="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden shadow-lg"
        style="background: var(--vf-bg-input); border: 1px solid var(--vf-border-color-input); border-radius: var(--vf-radius-input)"
      >
        <div class="max-h-56 overflow-auto py-1">
          <div v-if="itemsLoading" class="px-3 py-1.5 italic" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">
            Loading…
          </div>
          <div v-else-if="itemsError" class="px-3 py-1.5" style="font-size: var(--vf-font-size-small); color: var(--vf-danger)">
            {{ itemsError }}
          </div>
          <template v-else>
            <div
              v-for="item in filtered"
              :key="item.value"
              class="cursor-pointer truncate px-3 py-1.5 transition-colors hover:bg-[var(--vf-bg-selected)]"
              :style="{ fontSize: 'var(--vf-font-size)', color: 'var(--vf-color-input)' }"
              @click="add(item.value)"
            >
              {{ item.label }}
            </div>
            <div
              v-if="query.trim() && canCreate"
              class="cursor-pointer truncate px-3 py-1.5 transition-colors hover:bg-[var(--vf-bg-selected)]"
              :style="{ fontSize: 'var(--vf-font-size)', color: 'var(--vf-color-input)' }"
              @click="onEnter"
            >
              Create “{{ query.trim() }}”
            </div>
            <div
              v-else-if="!filtered.length"
              class="px-3 py-1.5 italic"
              style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)"
            >
              {{ available.length ? noResultsText : noOptionsText }}
            </div>
          </template>
        </div>
      </div>
    </div>

    <div v-if="description" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">
      {{ description }}
    </div>
    <div v-if="firstError" style="font-size: var(--vf-font-size-small); color: var(--vf-danger)">
      {{ firstError }}
    </div>
    <div v-if="s.after" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.after }}</div>
    </div>
  </div>
</template>
