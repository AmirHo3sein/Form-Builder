<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { schemaStr } from './_date'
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
const str = (k: string) => schemaStr(s.value, k)
const num = (k: string, fallback: number) => {
  const v = s.value[k]
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback
}

const labelText = computed(
  () => str('label') || (builder.settings.forceLabels === 'on' ? props.element.name : ''),
)
const disabled = computed(() => s.value.disabled === true)
const labelPosition = computed(() => (str('labelPosition') === 'left' ? 'left' : 'top'))

const min = computed(() => num('min', 0))
const max = computed(() => Math.max(num('max', 100), min.value + 1))
const step = computed(() => Math.abs(num('step', 1)) || 1)
const decimals = computed(() => (String(step.value).split('.')[1] ?? '').length)
const trackHeight = computed(() => str('height') || '160px')

function clamp(v: number): number {
  const stepped = Math.round((v - min.value) / step.value) * step.value + min.value
  return Number(Math.min(max.value, Math.max(min.value, stepped)).toFixed(decimals.value))
}

const current = computed(() => {
  const v = props.live && typeof props.value === 'number' ? props.value : num('default', min.value)
  return clamp(v)
})

const pct = computed(() => ((current.value - min.value) / (max.value - min.value)) * 100)

const tooltipMode = computed(() => str('tooltips') || 'always')
const dragging = ref(false)
const focused = ref(false)
const showTooltip = computed(() => {
  if (tooltipMode.value === 'always') return true
  if (!props.live) return false
  if (tooltipMode.value === 'drag') return dragging.value
  if (tooltipMode.value === 'focus') return focused.value
  return false
})

const trackEl = ref<HTMLElement | null>(null)

function valueFromPointer(e: PointerEvent): number {
  const rect = trackEl.value?.getBoundingClientRect()
  if (!rect || rect.height === 0) return current.value
  // Bottom of the track = min, top = max
  const ratio = Math.min(1, Math.max(0, (rect.bottom - e.clientY) / rect.height))
  return clamp(min.value + ratio * (max.value - min.value))
}

function onPointerDown(e: PointerEvent) {
  if (!props.live || disabled.value) return
  dragging.value = true
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  emit('update:value', valueFromPointer(e))
}
function onPointerMove(e: PointerEvent) {
  if (dragging.value) emit('update:value', valueFromPointer(e))
}
function onPointerUp() {
  dragging.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (!props.live || disabled.value) return
  let next: number | null = null
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current.value + step.value
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current.value - step.value
  else if (e.key === 'Home') next = min.value
  else if (e.key === 'End') next = max.value
  if (next === null) return
  e.preventDefault()
  emit('update:value', clamp(next))
}

const handleStyle = computed(() => ({
  bottom: `${pct.value}%`,
  width: 'var(--vf-slider-handle-size)',
  height: 'var(--vf-slider-handle-size)',
  background: 'var(--vf-bg-slider-handle, var(--vf-primary))',
  boxShadow: '0 0 0 2px #ffffff, 0 1px 3px rgba(0, 0, 0, 0.35)',
}))
</script>

<template>
  <div :class="[disabled ? 'opacity-70' : '', fieldWrapperClass(labelPosition)]">
    <label v-if="labelText" class="flex items-center gap-1 text-[14px] font-medium" :class="fieldLabelClass(labelPosition)" style="color: var(--vf-color-input)">
      {{ labelText }}
      <span v-if="str('info')" :title="str('info')" class="inline-flex cursor-help" style="color: var(--vf-color-muted)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-3.5 w-3.5"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
      </span>
    </label>

    <div :class="fieldBodyClass(labelPosition)">
      <div v-if="str('before')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('before') }}</div>
      <div v-if="str('between')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('between') }}</div>

      <div
        ref="trackEl"
        class="relative my-2 ml-1.5 select-none rounded-full"
        :class="live && !disabled ? 'cursor-pointer' : ''"
        :style="{ width: 'var(--vf-slider-height)', height: trackHeight, background: 'var(--vf-bg-passive)', touchAction: 'none' }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <div
          class="absolute inset-x-0 bottom-0 rounded-full"
          :style="{ height: `${pct}%`, background: 'var(--vf-primary)' }"
        />
        <div
          class="absolute left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full outline-none"
          :class="live && !disabled ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''"
          :style="handleStyle"
          role="slider"
          aria-orientation="vertical"
          :aria-valuemin="min"
          :aria-valuemax="max"
          :aria-valuenow="current"
          :tabindex="live && !disabled ? 0 : -1"
          @keydown="onKeydown"
          @focus="focused = true"
          @blur="focused = false"
        >
          <div
            v-if="showTooltip"
            class="pointer-events-none absolute top-1/2 left-full ml-2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap"
            :style="{ background: 'var(--vf-primary)', color: 'var(--vf-color-on-primary, #ffffff)' }"
          >
            {{ current }}
          </div>
        </div>
      </div>

      <div v-if="str('description')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('description') }}</div>
      <div v-if="errors && errors.length" class="text-[13px]" style="color: var(--vf-danger)">{{ errors[0] }}</div>
      <div v-if="str('after')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
    </div>
  </div>
</template>
