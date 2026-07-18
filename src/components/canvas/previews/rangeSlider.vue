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

function clamp(v: number): number {
  const stepped = Math.round((v - min.value) / step.value) * step.value + min.value
  return Number(Math.min(max.value, Math.max(min.value, stepped)).toFixed(decimals.value))
}

/** value = [low, high] */
const pair = computed<[number, number]>(() => {
  const raw = props.live && Array.isArray(props.value) ? props.value : s.value.default
  const arr = Array.isArray(raw) ? raw : []
  const a = typeof arr[0] === 'number' ? arr[0] : min.value
  const b = typeof arr[1] === 'number' ? arr[1] : max.value
  const lo = clamp(Math.min(a, b))
  const hi = clamp(Math.max(a, b))
  return [lo, hi]
})

const pcts = computed(() => pair.value.map((v) => ((v - min.value) / (max.value - min.value)) * 100))

const tooltipMode = computed(() => str('tooltips') || 'always')
const dragging = ref<number | null>(null)
const focusedIdx = ref<number | null>(null)

function showTooltip(idx: number): boolean {
  if (tooltipMode.value === 'always') return true
  if (!props.live) return false
  if (tooltipMode.value === 'drag') return dragging.value === idx
  if (tooltipMode.value === 'focus') return focusedIdx.value === idx
  return false
}

const trackEl = ref<HTMLElement | null>(null)

function valueFromPointer(e: PointerEvent): number {
  const rect = trackEl.value?.getBoundingClientRect()
  if (!rect || rect.width === 0) return pair.value[0]
  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
  return clamp(min.value + ratio * (max.value - min.value))
}

function emitAt(idx: number, v: number) {
  const [lo, hi] = pair.value
  if (idx === 0) emit('update:value', [Math.min(v, hi), hi])
  else emit('update:value', [lo, Math.max(v, lo)])
}

function onPointerDown(e: PointerEvent) {
  if (!props.live || disabled.value) return
  const v = valueFromPointer(e)
  const [lo, hi] = pair.value
  // Grab the nearest handle (upper wins on tie so a full-left pair can move right)
  const idx = Math.abs(v - lo) < Math.abs(v - hi) ? 0 : 1
  dragging.value = idx
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  emitAt(idx, v)
}
function onPointerMove(e: PointerEvent) {
  if (dragging.value !== null) emitAt(dragging.value, valueFromPointer(e))
}
function onPointerUp() {
  dragging.value = null
}

function onKeydown(idx: number, e: KeyboardEvent) {
  if (!props.live || disabled.value) return
  const cur = pair.value[idx]
  let next: number | null = null
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = cur + step.value
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = cur - step.value
  else if (e.key === 'Home') next = min.value
  else if (e.key === 'End') next = max.value
  if (next === null) return
  e.preventDefault()
  emitAt(idx, clamp(next))
}

const handleBaseStyle = {
  width: 'var(--vf-slider-handle-size)',
  height: 'var(--vf-slider-handle-size)',
  background: 'var(--vf-bg-slider-handle, var(--vf-primary))',
  boxShadow: '0 0 0 2px #ffffff, 0 1px 3px rgba(0, 0, 0, 0.35)',
}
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
        class="relative mx-1.5 mb-2 select-none rounded-full"
        :class="[tooltipMode === 'always' ? 'mt-8' : 'mt-3', live && !disabled ? 'cursor-pointer' : '']"
        :style="{ height: 'var(--vf-slider-height)', background: 'var(--vf-bg-passive)', touchAction: 'none' }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <div
          class="absolute inset-y-0 rounded-full"
          :style="{ left: `${pcts[0]}%`, width: `${pcts[1] - pcts[0]}%`, background: 'var(--vf-primary)' }"
        />
        <div
          v-for="idx in [0, 1]"
          :key="idx"
          class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none"
          :class="live && !disabled ? (dragging === idx ? 'cursor-grabbing' : 'cursor-grab') : ''"
          :style="{ ...handleBaseStyle, left: `${pcts[idx]}%` }"
          role="slider"
          :aria-valuemin="min"
          :aria-valuemax="max"
          :aria-valuenow="pair[idx]"
          :tabindex="live && !disabled ? 0 : -1"
          @keydown="onKeydown(idx, $event)"
          @focus="focusedIdx = idx"
          @blur="focusedIdx = null"
        >
          <div
            v-if="showTooltip(idx)"
            class="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap"
            :style="{ background: 'var(--vf-primary)', color: 'var(--vf-color-on-primary, #ffffff)' }"
          >
            {{ pair[idx] }}
          </div>
        </div>
      </div>

      <div v-if="str('description')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('description') }}</div>
      <div v-if="errors && errors.length" class="text-[13px]" style="color: var(--vf-danger)">{{ errors[0] }}</div>
      <div v-if="str('after')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
    </div>
  </div>
</template>
