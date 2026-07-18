<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { getElementDefinition, hasElementDefinition } from '@/registry'
import ElementIcon from '@/components/icons/ElementIcon.vue'

const props = defineProps<{ element: BuilderElement }>()

const builder = useBuilderStore()

const iconKey = computed(() =>
  hasElementDefinition(props.element.type)
    ? getElementDefinition(props.element.type).icon
    : props.element.type,
)

const isSelected = computed(() => builder.selectedId === props.element.id)
const isContainer = computed(() => Array.isArray(props.element.children))

type DropPos = 'before' | 'after' | 'inside' | null
const dropPos = ref<DropPos>(null)

function select() {
  builder.selectedId = props.element.id
}

function onDragStart(event: DragEvent) {
  if (!event.dataTransfer) return
  event.dataTransfer.setData('application/x-move-element', props.element.id)
  event.dataTransfer.effectAllowed = 'move'
}

function onDragOver(event: DragEvent) {
  const dt = event.dataTransfer
  if (!dt) return
  const types = Array.from(dt.types)
  const isMove = types.includes('application/x-move-element')
  const isNew = types.includes('application/x-new-element')
  if (!isMove && !isNew) return
  event.preventDefault()
  event.stopPropagation()
  dt.dropEffect = isMove ? 'move' : 'copy'

  const target = event.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const y = event.clientY - rect.top
  if (
    isContainer.value &&
    y > rect.height * 0.3 &&
    y < rect.height * 0.7
  ) {
    dropPos.value = 'inside'
  } else {
    dropPos.value = y < rect.height / 2 ? 'before' : 'after'
  }
}

function onDragLeave() {
  dropPos.value = null
}

function onDrop(event: DragEvent) {
  const pos = dropPos.value
  dropPos.value = null
  const dt = event.dataTransfer
  if (!dt || !pos) return
  event.preventDefault()
  event.stopPropagation()

  const moveId = dt.getData('application/x-move-element')
  const newType = dt.getData('application/x-new-element')
  if (!moveId && !newType) return

  // Resolve the real location in the store tree (the rendered node may be a
  // filtered copy when a tree search is active).
  const loc = builder.find(props.element.id)
  if (!loc) return

  let parentId: string | null
  let index: number
  if (pos === 'inside') {
    parentId = props.element.id
    index = loc.element.children?.length ?? 0
  } else {
    parentId = loc.parent?.id ?? null
    index = pos === 'before' ? loc.index : loc.index + 1
  }

  if (moveId) {
    if (moveId === props.element.id && pos === 'inside') return
    builder.moveElement(moveId, parentId, index)
  } else {
    builder.addElement(newType, parentId, index)
  }
}

function duplicate() {
  builder.duplicateElement(props.element.id)
}

function remove() {
  builder.removeElement(props.element.id)
}
</script>

<template>
  <div>
    <!-- Node row -->
    <div
      class="group relative flex h-7 cursor-pointer select-none items-center gap-1.5 rounded px-1.5 transition-colors"
      :class="[
        isSelected
          ? 'bg-accent-600/20 text-white'
          : 'text-chrome-300 hover:bg-chrome-800 hover:text-chrome-200',
        dropPos === 'inside'
          ? 'bg-accent-600/15 outline outline-1 outline-accent-600'
          : '',
      ]"
      draggable="true"
      @click.stop="select"
      @dragstart="onDragStart"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
    >
      <!-- before / after drop indicators -->
      <div
        v-if="dropPos === 'before'"
        class="pointer-events-none absolute -top-px left-0 right-0 h-0.5 rounded bg-accent-500"
      />
      <div
        v-if="dropPos === 'after'"
        class="pointer-events-none absolute -bottom-px left-0 right-0 h-0.5 rounded bg-accent-500"
      />

      <span
        class="shrink-0"
        :class="isSelected ? 'text-accent-400' : 'text-chrome-400'"
      >
        <ElementIcon :icon="iconKey" class="h-3.5 w-3.5" />
      </span>

      <span class="min-w-0 flex-1 truncate text-[13px]">{{
        element.name
      }}</span>

      <span
        class="shrink-0 text-[11px] text-chrome-400/80 group-hover:hidden"
        >{{ element.type }}</span
      >

      <!-- Hover actions -->
      <span class="hidden shrink-0 items-center gap-0.5 group-hover:flex">
        <button
          type="button"
          title="Duplicate"
          class="flex h-5 w-5 items-center justify-center rounded text-chrome-400 transition-colors hover:bg-chrome-700 hover:text-white"
          @click.stop="duplicate"
        >
          <svg
            viewBox="0 0 24 24"
            class="h-3 w-3"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="12" height="12" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
        <button
          type="button"
          title="Delete"
          class="flex h-5 w-5 items-center justify-center rounded text-chrome-400 transition-colors hover:bg-chrome-700 hover:text-red-400"
          @click.stop="remove"
        >
          <svg
            viewBox="0 0 24 24"
            class="h-3 w-3"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
            <path d="M10 11v6M14 11v6" />
          </svg>
        </button>
      </span>
    </div>

    <!-- Children with connector line -->
    <div
      v-if="element.children && element.children.length > 0"
      class="ml-[13px] border-l border-chrome-700/80 pl-1"
    >
      <TreeNode
        v-for="child in element.children"
        :key="child.id"
        :element="child"
      />
    </div>
  </div>
</template>
