<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import TreeNode from '@/components/shell/TreeNode.vue'

const builder = useBuilderStore()
const ui = useUiStore()

const query = computed(() => ui.search.trim().toLowerCase())

/** Keep nodes whose name matches, or that contain a matching descendant. */
function filterTree(list: BuilderElement[], q: string): BuilderElement[] {
  const out: BuilderElement[] = []
  for (const el of list) {
    const selfMatch = el.name.toLowerCase().includes(q)
    const kids = el.children ? filterTree(el.children, q) : undefined
    if (selfMatch) {
      out.push(el)
    } else if (kids && kids.length > 0) {
      out.push({ ...el, children: kids })
    }
  }
  return out
}

const nodes = computed<BuilderElement[]>(() =>
  query.value ? filterTree(builder.tree, query.value) : builder.tree,
)

/* Root row drop target: append to form root */
const rootHover = ref(false)

function payloadTypes(event: DragEvent): { move: boolean; add: boolean } {
  const types = event.dataTransfer ? Array.from(event.dataTransfer.types) : []
  return {
    move: types.includes('application/x-move-element'),
    add: types.includes('application/x-new-element'),
  }
}

function onRootDragOver(event: DragEvent) {
  const { move, add } = payloadTypes(event)
  if (!move && !add) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = move ? 'move' : 'copy'
  rootHover.value = true
}

function onRootDrop(event: DragEvent) {
  rootHover.value = false
  if (!event.dataTransfer) return
  const moveId = event.dataTransfer.getData('application/x-move-element')
  const newType = event.dataTransfer.getData('application/x-new-element')
  if (!moveId && !newType) return
  event.preventDefault()
  if (moveId) {
    builder.moveElement(moveId, null, builder.tree.length)
  } else {
    builder.addElement(newType, null, builder.tree.length)
  }
}
</script>

<template>
  <div class="px-2 pb-3 pt-0.5">
    <!-- Root node: the form itself -->
    <div
      class="flex h-7 cursor-pointer select-none items-center gap-2 rounded px-1.5 text-[13px] font-semibold text-chrome-200 transition-colors hover:bg-chrome-800"
      :class="{ 'bg-accent-600/15 outline outline-1 outline-accent-600': rootHover }"
      title="Form root — click to deselect"
      @click="builder.selectedId = null"
      @dragover="onRootDragOver"
      @dragleave="rootHover = false"
      @drop="onRootDrop"
    >
      <svg
        viewBox="0 0 24 24"
        class="h-3.5 w-3.5 shrink-0 text-accent-500"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="3.5" width="18" height="17" rx="2" />
        <path d="M6.5 8h11M6.5 12h11M6.5 16h6" />
      </svg>
      <span class="truncate">{{ builder.settings.name }}</span>
    </div>

    <!-- Tree -->
    <div
      v-if="nodes.length > 0"
      class="ml-[13px] border-l border-chrome-700/80 pl-1"
    >
      <TreeNode v-for="node in nodes" :key="node.id" :element="node" />
    </div>

    <div
      v-else
      class="px-2 py-8 text-center text-[13px] text-chrome-400"
    >
      {{ query ? 'No matching elements' : 'No elements yet' }}
    </div>
  </div>
</template>
