<script setup lang="ts">
/**
 * ElementWrapper — editor-mode chrome around each rendered element:
 * hover/selected outlines, name chip, duplicate/delete actions, drag & drop.
 * In live mode it renders the bare preview component (no chrome).
 */
import { computed, defineAsyncComponent, defineComponent, h, ref } from 'vue'
import type { Component } from 'vue'
import type { BuilderElement, ColumnsConfig } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import { getElementDefinition, hasElementDefinition } from '@/registry'
import { resolveColSpan, breakpointKeyFor, clampSpan } from '@/logic/columns'
import { useDnd, dropPositionFor, startMove, type DropPosition } from './useDnd'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  data: Record<string, unknown>
  errors: Record<string, string[]>
  /** Column span (1-12) computed by FormRenderer for the active device breakpoint. */
  colSpan: number
}>()

const emit = defineEmits<{
  (e: 'update', name: string, value: unknown): void
}>()

const builder = useBuilderStore()
const ui = useUiStore()
const { accept, performDrop } = useDnd()

/* ---------------- preview component resolution ---------------- */

const previewModules = import.meta.glob('./previews/*.vue')
const previewCache = new Map<string, Component>()

function resolvePreview(type: string): Component {
  const cached = previewCache.get(type)
  if (cached) return cached
  const loader =
    previewModules[`./previews/${type}.vue`] ?? previewModules['./previews/fallback.vue']
  const comp: Component = loader
    ? defineAsyncComponent(loader as () => Promise<Component>)
    : defineComponent({
        name: 'MissingPreview',
        render: () =>
          h(
            'div',
            { class: 'text-xs text-red-500 border border-dashed border-red-400 rounded p-2' },
            `Missing preview: ${type}`,
          ),
      })
  previewCache.set(type, comp)
  return comp
}

const previewComp = computed(() => resolvePreview(props.element.type))

/* ---------------- selection / container info ---------------- */

const selected = computed(() => builder.selectedId === props.element.id)

const isContainer = computed(
  () =>
    hasElementDefinition(props.element.type) &&
    !!getElementDefinition(props.element.type).container,
)

/** Empty containers accept drops "inside" (as first child). */
const allowInside = computed(
  () => isContainer.value && (props.element.children?.length ?? 0) === 0,
)

/** Containers additionally receive the full data/errors maps. */
const containerProps = computed(() =>
  isContainer.value ? { data: props.data, allErrors: props.errors } : {},
)

function select() {
  builder.selectedId = props.element.id
}

/* ---------------- drag & drop ---------------- */

const rootEl = ref<HTMLElement | null>(null)
const dropPos = ref<DropPosition | null>(null)

function onDragStart(e: DragEvent) {
  startMove(e, props.element.id)
}

function onDragOver(e: DragEvent) {
  if (!accept(e)) return
  e.stopPropagation()
  if (rootEl.value) {
    dropPos.value = dropPositionFor(e, rootEl.value, allowInside.value)
  }
}

function onDragLeave(e: DragEvent) {
  const rt = e.relatedTarget as Node | null
  if (rt && rootEl.value?.contains(rt)) return
  dropPos.value = null
}

function onDrop(e: DragEvent) {
  const pos = dropPos.value ?? 'after'
  dropPos.value = null
  if (pos === 'inside') {
    performDrop(e, props.element.id, props.element.children?.length ?? 0)
    return
  }
  const loc = builder.find(props.element.id)
  if (!loc) return
  performDrop(e, loc.parent?.id ?? null, loc.index + (pos === 'after' ? 1 : 0))
}

/* ---------------- column resize (drag handle) ---------------- */

/**
 * The element whose own `columns` value is actually meaningful. A field
 * dropped as the sole child of a column slot (e.g. inside a 2/3/4-columns
 * container) always renders at 12/12 of that slot — the slot itself is what
 * holds the width relative to the outer row. Walk up past any such
 * "sole occupant" wrappers to find the element the resize should apply to.
 */
const resizeTargetId = computed(() => {
  let current = props.element
  let loc = builder.find(current.id)
  while (loc && loc.list.length === 1 && loc.parent) {
    const parentLoc = builder.find(loc.parent.id)
    if (!parentLoc || parentLoc.list.length <= 1) break
    current = loc.parent
    loc = parentLoc
  }
  return current.id
})

const resizeTargetSpan = computed(() => {
  const loc = builder.find(resizeTargetId.value)
  if (!loc) return props.colSpan
  return resolveColSpan(loc.element.schema.columns, ui.device, builder.settings.columns)
})

/** Live span shown in the badge while dragging (retargeted or not). */
const liveBadgeSpan = ref<number | null>(null)
const badgeSpan = computed(() => liveBadgeSpan.value ?? resizeTargetSpan.value)

/**
 * This element's own rendered width only changes when it IS the resize
 * target; otherwise its true colSpan (from FormRenderer) is untouched even
 * while an ancestor slot is being resized.
 */
const effectiveSpan = computed(() =>
  liveBadgeSpan.value !== null && resizeTargetId.value === props.element.id
    ? liveBadgeSpan.value
    : props.colSpan,
)
const gridStyle = computed(() => ({
  gridColumn: `span ${effectiveSpan.value} / span ${effectiveSpan.value}`,
}))

function onResizeStart(e: MouseEvent) {
  e.preventDefault()
  e.stopPropagation()

  const targetId = resizeTargetId.value
  const targetEl =
    targetId === props.element.id
      ? rootEl.value
      : document.querySelector<HTMLElement>(`[data-el-id="${targetId}"]`)
  const row = targetEl?.parentElement
  if (!targetEl || !row) return

  const pxPerColumn = row.getBoundingClientRect().width / 12
  const startX = e.clientX
  const startSpan = resizeTargetSpan.value
  liveBadgeSpan.value = startSpan

  function onMove(ev: MouseEvent) {
    const deltaSteps = Math.round((ev.clientX - startX) / pxPerColumn)
    const next = clampSpan(startSpan + deltaSteps)
    liveBadgeSpan.value = next
    // Imperative preview: when retargeted to an ancestor, this component's
    // own gridStyle doesn't touch that ancestor's box, so drive it directly.
    if (targetId !== props.element.id) {
      targetEl!.style.gridColumn = `span ${next} / span ${next}`
    }
  }

  function onUp() {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
    const finalSpan = liveBadgeSpan.value
    liveBadgeSpan.value = null
    if (finalSpan !== null && finalSpan !== startSpan) {
      const bpKey = breakpointKeyFor(ui.device)
      const loc = builder.find(targetId)
      const current = (loc?.element.schema.columns as ColumnsConfig | undefined) ?? {}
      const bp = { ...(current[bpKey] ?? {}), container: finalSpan }
      builder.updateSchema(targetId, { columns: { ...current, [bpKey]: bp } })
    } else if (targetId !== props.element.id) {
      // No change committed — clear the imperative preview style so the
      // ancestor's Vue-managed style (unchanged) is what's left in effect.
      targetEl!.style.gridColumn = ''
    }
  }

  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}
</script>

<template>
  <!-- Live mode: bare preview, no chrome -->
  <component
    :is="previewComp"
    v-if="live"
    :element="element"
    :live="true"
    :value="data[element.name]"
    :errors="errors[element.name]"
    :style="gridStyle"
    v-bind="containerProps"
    @update:value="(v: unknown) => emit('update', element.name, v)"
    @update="(name: string, value: unknown) => emit('update', name, value)"
  />

  <!-- Editor mode: chrome wrapper -->
  <div
    v-else
    ref="rootEl"
    :data-el-id="element.id"
    :data-el-type="element.type"
    class="group relative cursor-pointer rounded"
    :class="[
      selected
        ? 'ring-2 ring-accent-500'
        : 'hover:ring-1 hover:ring-accent-500/40',
      dropPos === 'inside' ? 'ring-2 ring-accent-500/70 bg-accent-500/5' : '',
    ]"
    :style="gridStyle"
    draggable="true"
    @click.stop="select"
    @dragstart.stop="onDragStart"
    @dragend="dropPos = null"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop.stop="onDrop"
  >
    <!-- drop indicators -->
    <div
      v-if="dropPos === 'before'"
      class="pointer-events-none absolute -top-[5px] left-0 right-0 z-10 h-0.5 rounded bg-accent-500"
    />
    <div
      v-if="dropPos === 'after'"
      class="pointer-events-none absolute -bottom-[5px] left-0 right-0 z-10 h-0.5 rounded bg-accent-500"
    />

    <!-- name chip -->
    <div
      v-if="selected"
      class="absolute -top-2.5 left-2 z-10 rounded bg-accent-600 px-1.5 text-[10px] font-medium leading-4 text-white"
    >
      {{ element.name }}
    </div>

    <!-- column-span badge -->
    <div
      v-if="selected"
      class="absolute top-1/2 -left-[9px] z-10 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded border border-accent-500 bg-chrome-900 text-[9px] font-semibold text-accent-400 select-none"
    >
      {{ badgeSpan }}
    </div>

    <!-- resize handle -->
    <div
      v-if="selected"
      class="absolute top-1/2 -right-[5px] z-10 h-2.5 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-sm border border-accent-600 bg-white shadow-sm hover:scale-125"
      title="Drag to resize columns"
      @mousedown="onResizeStart"
      @click.stop
    />

    <!-- action bar -->
    <div v-if="selected" class="absolute right-1 top-1 z-10 flex gap-0.5">
      <button
        type="button"
        title="Duplicate"
        class="flex h-5 w-5 items-center justify-center rounded bg-accent-600 text-white shadow hover:bg-accent-700"
        @click.stop="builder.duplicateElement(element.id)"
      >
        <svg viewBox="0 0 24 24" class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="12" height="12" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      </button>
      <button
        type="button"
        title="Delete"
        class="flex h-5 w-5 items-center justify-center rounded bg-accent-600 text-white shadow hover:bg-red-500"
        @click.stop="builder.removeElement(element.id)"
      >
        <svg viewBox="0 0 24 24" class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 6h18" />
          <path d="M8 6V4h8v2" />
          <path d="M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      </button>
    </div>

    <component
      :is="previewComp"
      :element="element"
      :live="false"
      :value="data[element.name]"
      :errors="errors[element.name]"
      v-bind="containerProps"
      @update:value="(v: unknown) => emit('update', element.name, v)"
      @update="(name: string, value: unknown) => emit('update', name, value)"
    />
  </div>
</template>
