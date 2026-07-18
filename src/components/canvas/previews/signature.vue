<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import {
  useFieldPreview,
  rowStyle,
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
  description,
  before,
  between,
  after,
  disabled,
  readonly,
  firstError,
  current,
  labelPosition,
} = useFieldPreview(props)

type Tab = 'draw' | 'type' | 'upload'
const tabs: { key: Tab; label: string }[] = [
  { key: 'draw', label: 'Draw' },
  { key: 'type', label: 'Type' },
  { key: 'upload', label: 'Upload' },
]
const tab = ref<Tab>('draw')

const interactive = computed(() => props.live && !disabled.value && !readonly.value)
const rowStyles = computed(() => rowStyle(disabled.value))

/* ---------------- Draw ---------------- */

const canvasRef = ref<HTMLCanvasElement | null>(null)
const hasInk = ref(false)
let ctx: CanvasRenderingContext2D | null = null
let drawing = false
let last: { x: number; y: number } | null = null

function setupCanvas() {
  const c = canvasRef.value
  if (!c) return
  const dpr = window.devicePixelRatio || 1
  const rect = c.getBoundingClientRect()
  c.width = Math.max(1, Math.round(rect.width * dpr))
  c.height = Math.max(1, Math.round(rect.height * dpr))
  ctx = c.getContext('2d')
  if (ctx) {
    ctx.scale(dpr, dpr)
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = getComputedStyle(c).getPropertyValue('--vf-color-input').trim() || '#1f2937'
  }
}

onMounted(() => {
  if (tab.value === 'draw') setupCanvas()
})

watch(tab, async (t) => {
  if (t === 'draw') {
    await nextTick()
    setupCanvas()
  }
})

function pointerDown(e: PointerEvent) {
  if (!interactive.value) return
  drawing = true
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  last = { x: e.offsetX, y: e.offsetY }
}

function pointerMove(e: PointerEvent) {
  if (!drawing || !ctx || !last) return
  const next = { x: e.offsetX, y: e.offsetY }
  ctx.beginPath()
  ctx.moveTo(last.x, last.y)
  ctx.lineTo(next.x, next.y)
  ctx.stroke()
  last = next
  hasInk.value = true
}

function pointerUp() {
  if (!drawing) return
  drawing = false
  last = null
  if (hasInk.value && canvasRef.value) {
    emit('update:value', canvasRef.value.toDataURL())
  }
}

function clearDrawing() {
  const c = canvasRef.value
  if (c && ctx) ctx.clearRect(0, 0, c.width, c.height)
  hasInk.value = false
  emit('update:value', '')
}

/* ---------------- Type ---------------- */

const typed = computed(() => {
  const v = current.value
  return typeof v === 'string' && !v.startsWith('data:') ? v : ''
})

function onTypeInput(e: Event) {
  emit('update:value', (e.target as HTMLInputElement).value)
}

/* ---------------- Upload ---------------- */

const uploadName = ref('')

function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadName.value = file.name
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') emit('update:value', reader.result)
  }
  reader.readAsDataURL(file)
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

    <div class="flex items-center gap-1">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        class="cursor-pointer rounded px-2 py-0.5 text-[12px] font-medium"
        :style="
          tab === t.key
            ? { background: 'var(--vf-bg-selected)', color: 'var(--vf-color-input)' }
            : { color: 'var(--vf-color-muted)' }
        "
        :tabindex="live ? undefined : -1"
        @click="tab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- Draw -->
    <div v-if="tab === 'draw'" class="vf-row relative h-28 overflow-hidden" :style="rowStyles">
      <canvas
        v-if="live"
        ref="canvasRef"
        class="absolute inset-0 h-full w-full touch-none"
        :class="interactive ? 'cursor-crosshair' : ''"
        @pointerdown="pointerDown"
        @pointermove="pointerMove"
        @pointerup="pointerUp"
        @pointercancel="pointerUp"
      />
      <div
        class="pointer-events-none absolute right-4 bottom-6 left-4 border-t"
        style="border-color: var(--vf-gray-300)"
      />
      <div
        v-if="!hasInk"
        class="pointer-events-none absolute inset-x-0 bottom-8 text-center italic"
        :style="{ fontSize: 'var(--vf-font-size-small)', color: 'var(--vf-color-placeholder)' }"
      >
        Sign here
      </div>
      <button
        v-if="live && hasInk"
        type="button"
        class="absolute top-1.5 right-1.5 cursor-pointer rounded px-1.5 py-0.5 text-[11px] hover:bg-black/5"
        :style="{ color: 'var(--vf-color-muted)' }"
        @click="clearDrawing"
      >
        Clear
      </button>
    </div>

    <!-- Type -->
    <div v-else-if="tab === 'type'" class="vf-row flex items-stretch overflow-hidden" :style="rowStyles">
      <input
        type="text"
        class="w-full min-w-0 flex-1 bg-transparent font-serif italic outline-none"
        :style="{
          padding: 'var(--vf-py-input) var(--vf-px-input)',
          fontSize: '1.125rem',
          color: 'var(--vf-color-input)',
        }"
        placeholder="Type your signature"
        :value="typed"
        :readonly="readonly"
        :disabled="disabled"
        :tabindex="live ? undefined : -1"
        @input="onTypeInput"
      />
    </div>

    <!-- Upload -->
    <label
      v-else
      class="vf-row flex h-28 flex-col items-center justify-center gap-1.5"
      :class="interactive ? 'cursor-pointer' : ''"
      :style="{ ...rowStyles, borderStyle: 'dashed' }"
    >
      <svg
        viewBox="0 0 24 24"
        class="h-5 w-5"
        fill="none"
        stroke="var(--vf-color-muted)"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="m17 8-5-5-5 5" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
      <span :style="{ fontSize: 'var(--vf-font-size-small)', color: 'var(--vf-color-muted)' }">
        {{ uploadName || 'Click to upload signature image' }}
      </span>
      <input
        v-if="interactive"
        type="file"
        accept="image/*"
        class="hidden"
        :tabindex="-1"
        @change="onFile"
      />
    </label>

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
