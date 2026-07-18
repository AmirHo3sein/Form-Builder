<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  useFieldPreview,
  rowStyle,
  controlStyle,
  addonStyle,
  mutedStyle,
  labelStyle,
  errorStyle,
  fieldWrapperClass,
  fieldLabelClass,
  fieldBodyClass,
  type PreviewProps,
} from './_shared'

const props = defineProps<PreviewProps>()
const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const {
  label,
  info,
  placeholder,
  description,
  before,
  between,
  after,
  addonAfter,
  disabled,
  readonly,
  firstError,
  current,
  labelPosition,
} = useFieldPreview(props)

interface Country {
  code: string
  name: string
  flag: string
  dial: string
}

const countries: Country[] = [
  { code: 'US', name: 'United States', flag: '\u{1F1FA}\u{1F1F8}', dial: '+1' },
  { code: 'GB', name: 'United Kingdom', flag: '\u{1F1EC}\u{1F1E7}', dial: '+44' },
  { code: 'DE', name: 'Germany', flag: '\u{1F1E9}\u{1F1EA}', dial: '+49' },
  { code: 'FR', name: 'France', flag: '\u{1F1EB}\u{1F1F7}', dial: '+33' },
  { code: 'ES', name: 'Spain', flag: '\u{1F1EA}\u{1F1F8}', dial: '+34' },
  { code: 'IT', name: 'Italy', flag: '\u{1F1EE}\u{1F1F9}', dial: '+39' },
  { code: 'NL', name: 'Netherlands', flag: '\u{1F1F3}\u{1F1F1}', dial: '+31' },
  { code: 'HU', name: 'Hungary', flag: '\u{1F1ED}\u{1F1FA}', dial: '+36' },
]

const fallbackCountry: Country = countries[0]!
const selectedIdx = ref(0)
const open = ref(false)
const selected = computed(() => countries[selectedIdx.value] ?? fallbackCountry)

/** National part of the number = current value minus the dial code */
const national = computed(() => {
  const v = typeof current.value === 'string' ? current.value : ''
  const c = countries.find((c) => v.startsWith(c.dial))
  return c ? v.slice(c.dial.length) : v
})

// Sync the country selector with an externally provided value
watch(
  () => current.value,
  (v) => {
    if (typeof v !== 'string') return
    const i = countries.findIndex((c) => v.startsWith(c.dial))
    if (i >= 0) selectedIdx.value = i
  },
  { immediate: true },
)

const rowStyles = computed(() => rowStyle(disabled.value))

function pick(i: number) {
  selectedIdx.value = i
  open.value = false
  if (national.value) {
    emit('update:value', selected.value.dial + national.value)
  }
}

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  emit('update:value', raw ? selected.value.dial + raw : '')
}
</script>

<template>
  <div
    :class="[
      !live && 'pointer-events-none select-none',
      disabled && 'opacity-60',
      fieldWrapperClass(labelPosition),
    ]"
  >
    <label v-if="label" class="flex items-center gap-1.5 font-medium" :class="fieldLabelClass(labelPosition)" :style="labelStyle">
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
    <div v-if="before" :style="mutedStyle">{{ before }}</div>
    <div v-if="between" :style="mutedStyle">{{ between }}</div>

    <div class="vf-row relative flex items-stretch" :style="rowStyles">
      <button
        type="button"
        class="flex shrink-0 cursor-pointer items-center gap-1 rounded-l pl-3 pr-1.5 hover:bg-black/5"
        :tabindex="live ? undefined : -1"
        :disabled="disabled"
        aria-label="Select country"
        @click="open = !open"
      >
        <span class="text-[15px] leading-none">{{ selected.flag }}</span>
        <svg
          viewBox="0 0 24 24"
          class="h-3 w-3"
          fill="none"
          stroke="var(--vf-color-muted)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <span
        class="flex shrink-0 items-center pr-1"
        :style="{ color: 'var(--vf-color-muted)', fontSize: 'var(--vf-font-size)' }"
      >
        {{ selected.dial }}
      </span>
      <input
        type="tel"
        class="w-full min-w-0 flex-1 bg-transparent outline-none"
        :style="{ ...controlStyle, paddingLeft: '0.375rem' }"
        :placeholder="placeholder || undefined"
        :value="national"
        :readonly="readonly"
        :disabled="disabled"
        :tabindex="live ? undefined : -1"
        @input="onInput"
      />
      <span v-if="addonAfter" class="flex shrink-0 items-center px-2.5" :style="addonStyle">
        {{ addonAfter }}
      </span>

      <ul
        v-if="open && live"
        class="absolute top-full left-0 z-20 mt-1 max-h-52 w-56 overflow-auto rounded border py-1 shadow-lg"
        :style="{ background: 'var(--vf-bg-input)', borderColor: 'var(--vf-border-color-input)' }"
      >
        <li v-for="(c, i) in countries" :key="c.code">
          <button
            type="button"
            class="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left hover:bg-black/5"
            :style="{
              fontSize: 'var(--vf-font-size-small)',
              color: 'var(--vf-color-input)',
              background: i === selectedIdx ? 'var(--vf-bg-selected)' : undefined,
            }"
            @click="pick(i)"
          >
            <span class="text-[15px] leading-none">{{ c.flag }}</span>
            <span>{{ c.name }}</span>
            <span class="ml-auto" style="color: var(--vf-color-muted)">{{ c.dial }}</span>
          </button>
        </li>
      </ul>
    </div>

    <div v-if="after" :style="mutedStyle">{{ after }}</div>
    <div v-if="description" :style="mutedStyle">{{ description }}</div>
    <div v-if="firstError" :style="errorStyle">{{ firstError }}</div>
    </div>
  </div>
</template>

<style scoped>
.vf-row:focus-within {
  box-shadow: 0 0 0 var(--vf-ring-width) var(--vf-ring-color);
  border-color: var(--vf-primary) !important;
}
input::placeholder {
  color: var(--vf-color-placeholder);
}
</style>
