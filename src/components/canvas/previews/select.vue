<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { BuilderElement } from '@/types'
import Tooltip from '@/components/common/Tooltip.vue'
import { useBuilderStore } from '@/stores/builder'
import { sameValue, type NormalizedItem } from './_items'
import { useDataSourceItems, filterItems, limitItems } from './_selectCore'
import { fieldWrapperClass, fieldLabelClass, fieldBodyClass, isRequiredSchema } from './_shared'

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
const strictSearch = computed(() => !!s.value.strictSearch)
const allowCreate = computed(() => !!s.value.create)
const canDeselect = computed(() => !!s.value.canDeselect)
const canClear = computed(() => !!s.value.canClear)
const closeOnSelect = computed(() => s.value.closeOnSelect !== false)
const displayCaret = computed(() => s.value.displayCaret !== false)
const truncateText = computed(() => s.value.truncate !== false)
const openDirection = computed(() => (s.value.openDirection === 'top' || s.value.openDirection === 'bottom' ? s.value.openDirection : 'auto'))
const optionLimit = computed(() => s.value.optionLimit)
const noOptionsText = computed(() => (s.value.noOptionsText as string) || 'No options')
const noResultsText = computed(() => (s.value.noResultsText as string) || 'No results found')
const searchInputType = computed(() => (s.value.searchInputType as string) || 'text')
const autocompleteAttr = computed(() => (s.value.autocomplete as string) || undefined)
const labelPosition = computed(() => (s.value.labelPosition === 'left' ? 'left' : 'top'))
const isRequired = computed(() => isRequiredSchema(s.value))

const { items: sourceItems, itemsLoading, itemsError } = useDataSourceItems(s)

/** Options created at runtime via "Allow new option" (session-only, not persisted to the schema). */
const createdItems = ref<NormalizedItem[]>([])
const allItems = computed(() => [...sourceItems.value, ...createdItems.value])

const current = computed(() => (props.live ? props.value : s.value.default))
const selectedItem = computed(() => allItems.value.find((i) => sameValue(current.value, i.value)))

/* --- custom dropdown state --- */
const root = ref<HTMLElement | null>(null)
const open = ref(false)
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)

const filtered = computed(() => {
  const base = filterItems(allItems.value, query.value, strictSearch.value)
  return limitItems(base, optionLimit.value)
})

const exactMatch = computed(() =>
  allItems.value.some((i) => i.label.toLowerCase() === query.value.trim().toLowerCase()),
)
const showCreateRow = computed(
  () => allowCreate.value && query.value.trim() !== '' && !exactMatch.value,
)

function toggleOpen() {
  if (!props.live || disabled.value) return
  open.value = !open.value
  if (open.value && searchable.value) {
    query.value = ''
    requestAnimationFrame(() => searchInput.value?.focus())
  }
}

function pick(value: string) {
  if (canDeselect.value && sameValue(current.value, value)) {
    emit('update:value', undefined)
  } else {
    emit('update:value', value)
  }
  if (closeOnSelect.value) {
    open.value = false
    query.value = ''
  }
}

function createOption() {
  const label = query.value.trim()
  if (!label) return
  const value = label
  createdItems.value = [...createdItems.value, { value, label }]
  pick(value)
}

function clearValue(e: Event) {
  e.stopPropagation()
  emit('update:value', undefined)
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
        <option v-for="item in allItems" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <svg
        v-if="displayCaret"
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
        <span :class="truncateText ? 'truncate' : ''">{{ selectedItem ? selectedItem.label : placeholder || 'Select an option' }}</span>
        <span class="flex shrink-0 items-center gap-1">
          <button
            v-if="canClear && selectedItem"
            type="button"
            class="rounded-full p-0.5 hover:bg-black/5"
            title="Clear"
            @click="clearValue"
          >
            <svg viewBox="0 0 16 16" class="h-3 w-3" fill="none" stroke="var(--vf-color-muted)" stroke-width="1.8" stroke-linecap="round">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
          <svg
            v-if="displayCaret"
            viewBox="0 0 20 20"
            class="h-4 w-4 transition-transform"
            :class="{ 'rotate-180': open }"
            fill="none"
            stroke="var(--vf-color-muted)"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="m5 8 5 5 5-5" />
          </svg>
        </span>
      </div>

      <div
        v-if="live && open"
        class="absolute left-0 right-0 z-20 overflow-hidden shadow-lg"
        :class="openDirection === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'"
        style="background: var(--vf-bg-input); border: 1px solid var(--vf-border-color-input); border-radius: var(--vf-radius-input)"
      >
        <div v-if="searchable" class="p-1.5" style="border-bottom: 1px solid var(--vf-border-color-input)">
          <input
            ref="searchInput"
            v-model="query"
            :type="searchInputType"
            :autocomplete="autocompleteAttr"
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
          <div v-if="itemsLoading" class="px-3 py-1.5 italic" style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)">
            Loading…
          </div>
          <div v-else-if="itemsError" class="px-3 py-1.5" style="font-size: var(--vf-font-size-small); color: var(--vf-danger)">
            {{ itemsError }}
          </div>
          <template v-else>
            <div
              v-if="!filtered.length"
              class="px-3 py-1.5 italic"
              style="font-size: var(--vf-font-size-small); color: var(--vf-color-muted)"
            >
              {{ allItems.length ? noResultsText : noOptionsText }}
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
            <div
              v-if="showCreateRow"
              class="cursor-pointer px-3 py-1.5 font-medium transition-colors hover:bg-[var(--vf-bg-selected)]"
              style="font-size: var(--vf-font-size); color: var(--vf-primary)"
              @click="createOption"
            >
              + Create "{{ query.trim() }}"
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
