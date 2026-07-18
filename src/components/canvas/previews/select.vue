<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { normalizeItems, sameValue } from './_items'
import { fieldWrapperClass, fieldLabelClass, fieldBodyClass } from './_shared'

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
const native = computed(() => !!s.value.native)
const searchable = computed(() => !!s.value.search)
const labelPosition = computed(() => (s.value.labelPosition === 'left' ? 'left' : 'top'))

const items = computed(() => normalizeItems(s.value.items))
const current = computed(() => (props.live ? props.value : s.value.default))
const selectedItem = computed(() => items.value.find((i) => sameValue(current.value, i.value)))

/* --- custom dropdown state --- */
const root = ref<HTMLElement | null>(null)
const open = ref(false)
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((i) => i.label.toLowerCase().includes(q))
})

function toggleOpen() {
  if (!props.live || disabled.value) return
  open.value = !open.value
  if (open.value && searchable.value) {
    query.value = ''
    requestAnimationFrame(() => searchInput.value?.focus())
  }
}

function pick(value: string) {
  emit('update:value', value)
  open.value = false
  query.value = ''
}

function onNativeChange(event: Event) {
  emit('update:value', (event.target as HTMLSelectElement).value)
}

function onDocPointerDown(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}

onMounted(() => document.addEventListener('mousedown', onDocPointerDown))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocPointerDown))

const controlStyle = computed(() => ({
  background: disabled.value ? 'var(--vf-bg-disabled)' : 'var(--vf-bg-input)',
  color: selectedItem.value ? 'var(--vf-color-input)' : 'var(--vf-color-placeholder)',
  border: 'var(--vf-border-width-input) solid var(--vf-border-color-input)',
  borderRadius: 'var(--vf-radius-input)',
  padding: 'var(--vf-py-input) var(--vf-px-input)',
  minHeight: 'var(--vf-min-height-input)',
  fontSize: 'var(--vf-font-size)',
  lineHeight: 'var(--vf-line-height)',
}))
</script>

<template>
  <div ref="root" :class="[{ 'opacity-60': disabled }, fieldWrapperClass(labelPosition)]">
    <label
      v-if="label"
      class="flex items-center gap-1.5 font-medium"
      :class="fieldLabelClass(labelPosition)"
      style="font-size: 0.875rem; color: var(--vf-color-input)"
    >
      <span>{{ label }}</span>
      <span
        v-if="info"
        :title="info"
        class="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full text-[9px] font-bold"
        style="background: var(--vf-bg-passive); color: var(--vf-color-muted)"
        >?</span
      >
    </label>

    <div :class="fieldBodyClass(labelPosition)">
    <div v-if="s.between" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.between }}</div>
    <div v-if="s.before" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">{{ s.before }}</div>

    <!-- Native select -->
    <div v-if="native" class="relative" :class="{ 'pointer-events-none': !live || disabled }">
      <select
        class="w-full appearance-none pr-8 outline-none"
        :style="controlStyle"
        :tabindex="live ? 0 : -1"
        :disabled="disabled"
        :value="selectedItem ? selectedItem.value : ''"
        @change="onNativeChange"
      >
        <option value="" disabled hidden>{{ placeholder || 'Select an option' }}</option>
        <option v-for="item in items" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <svg
        viewBox="0 0 20 20"
        class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2"
        fill="none"
        stroke="var(--vf-color-muted)"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m5 8 5 5 5-5" />
      </svg>
    </div>

    <!-- Custom select -->
    <div v-else class="relative">
      <div
        class="flex w-full items-center justify-between gap-2"
        :class="[!live || disabled ? 'pointer-events-none' : 'cursor-pointer']"
        :style="controlStyle"
        :tabindex="live ? 0 : -1"
        role="combobox"
        :aria-expanded="open"
        @click="toggleOpen"
        @keydown.enter.prevent="toggleOpen"
      >
        <span class="truncate">{{ selectedItem ? selectedItem.label : placeholder || 'Select an option' }}</span>
        <svg
          viewBox="0 0 20 20"
          class="h-4 w-4 shrink-0 transition-transform"
          :class="{ 'rotate-180': open }"
          fill="none"
          stroke="var(--vf-color-muted)"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m5 8 5 5 5-5" />
        </svg>
      </div>

      <div
        v-if="live && open"
        class="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden shadow-lg"
        style="background: var(--vf-bg-input); border: 1px solid var(--vf-border-color-input); border-radius: var(--vf-radius-input)"
      >
        <div v-if="searchable" class="p-1.5" style="border-bottom: 1px solid var(--vf-border-color-input)">
          <input
            ref="searchInput"
            v-model="query"
            type="text"
            placeholder="Search…"
            class="w-full outline-none"
            style="
              background: var(--vf-bg-input);
              color: var(--vf-color-input);
              border: 1px solid var(--vf-border-color-input);
              border-radius: var(--vf-radius-input);
              padding: 0.25rem 0.5rem;
              font-size: var(--vf-font-size-small);
            "
          />
        </div>
        <div class="max-h-56 overflow-auto py-1">
          <div
            v-if="!filtered.length"
            class="px-3 py-1.5 italic"
            style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)"
          >
            No options found
          </div>
          <div
            v-for="item in filtered"
            :key="item.value"
            class="cursor-pointer truncate px-3 py-1.5 transition-colors"
            :style="{
              fontSize: 'var(--vf-font-size)',
              color: 'var(--vf-color-input)',
              background: sameValue(current, item.value) ? 'var(--vf-bg-selected)' : 'transparent',
              fontWeight: sameValue(current, item.value) ? 600 : 400,
            }"
            @click="pick(item.value)"
            @mouseenter="($event.target as HTMLElement).style.background = 'var(--vf-bg-selected)'"
            @mouseleave="($event.target as HTMLElement).style.background = sameValue(current, item.value) ? 'var(--vf-bg-selected)' : 'transparent'"
          >
            {{ item.label }}
          </div>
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
