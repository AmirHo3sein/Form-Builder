<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import TopBar from '@/components/shell/TopBar.vue'
import LeftPanel from '@/components/shell/LeftPanel.vue'
import RightPanel from '@/components/shell/RightPanel.vue'
import CanvasArea from '@/components/canvas/CanvasArea.vue'

const builder = useBuilderStore()
const ui = useUiStore()

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target
  if (!(t instanceof HTMLElement)) return false
  const tag = t.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    t.isContentEditable
  )
}

function onKeydown(e: KeyboardEvent) {
  if (isTyping(e)) return
  const mod = e.metaKey || e.ctrlKey
  const key = e.key.toLowerCase()

  if (mod && key === 'z') {
    e.preventDefault()
    if (e.shiftKey) builder.redo()
    else builder.undo()
    return
  }
  if (mod && key === 'y') {
    e.preventDefault()
    builder.redo()
    return
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && builder.selectedId) {
    e.preventDefault()
    builder.removeElement(builder.selectedId)
    return
  }
  if (e.key === 'Escape') {
    builder.selectedId = null
  }
}

onMounted(() => {
  builder.loadPersisted()
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="flex h-full flex-col overflow-hidden">
    <TopBar />
    <div class="flex min-h-0 flex-1">
      <LeftPanel v-if="ui.leftOpen" class="w-[300px] shrink-0" />
      <CanvasArea class="min-w-0 flex-1" />
      <RightPanel v-if="ui.rightOpen" class="w-[320px] shrink-0" />
    </div>
  </div>
</template>
