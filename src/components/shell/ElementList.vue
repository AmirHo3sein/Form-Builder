<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ElementCategory, ElementDefinition } from '@/types'
import { categories, listElements } from '@/registry'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import ElementIcon from '@/components/icons/ElementIcon.vue'

const builder = useBuilderStore()
const ui = useUiStore()

const category = ref<ElementCategory | null>(null)

const chips = computed(() => [
  { key: null as ElementCategory | null, label: 'All' },
  ...categories.map((c) => ({ key: c.key as ElementCategory | null, label: c.label })),
])

interface Group {
  key: string
  label: string
  items: ElementDefinition[]
}

const groups = computed<Group[]>(() => {
  const items = listElements(category.value ?? undefined, ui.search)
  if (category.value) {
    const cat = categories.find((c) => c.key === category.value)
    return items.length
      ? [{ key: category.value, label: cat?.label ?? '', items }]
      : []
  }
  return categories
    .map((c) => ({
      key: c.key as string,
      label: c.label,
      items: items.filter((d) => d.category === c.key),
    }))
    .filter((g) => g.items.length > 0)
})

const isEmpty = computed(() => groups.value.length === 0)

function onDragStart(event: DragEvent, def: ElementDefinition) {
  if (!event.dataTransfer) return
  event.dataTransfer.setData('application/x-new-element', def.type)
  event.dataTransfer.effectAllowed = 'copy'
}

function addToRoot(def: ElementDefinition) {
  builder.addElement(def.type)
}
</script>

<template>
  <div class="pb-3">
    <!-- Category chips -->
    <div class="flex flex-wrap gap-1.5 px-3 pb-1 pt-0.5">
      <button
        v-for="chip in chips"
        :key="chip.label"
        type="button"
        class="h-6 rounded-full px-2.5 text-[12px] font-medium transition-colors"
        :class="
          category === chip.key
            ? 'bg-accent-600 text-white'
            : 'bg-chrome-700 text-chrome-300 hover:bg-chrome-600 hover:text-chrome-200'
        "
        @click="category = chip.key"
      >
        {{ chip.label }}
      </button>
    </div>

    <!-- Empty state -->
    <div
      v-if="isEmpty"
      class="px-3 py-10 text-center text-[13px] text-chrome-400"
    >
      No elements found
    </div>

    <!-- Grouped element rows -->
    <template v-else>
      <div v-for="group in groups" :key="group.key">
        <div
          class="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-chrome-400"
        >
          {{ group.label }}
        </div>
        <div class="space-y-0.5 px-1.5">
          <div
            v-for="def in group.items"
            :key="def.type"
            class="flex cursor-grab select-none items-center gap-2.5 rounded px-1.5 py-1.5 transition-colors hover:bg-chrome-800 active:cursor-grabbing"
            draggable="true"
            :title="`${def.label} — double-click to add`"
            @dragstart="onDragStart($event, def)"
            @dblclick="addToRoot(def)"
          >
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-chrome-700 text-chrome-300"
            >
              <ElementIcon :icon="def.icon" class="h-[18px] w-[18px]" />
            </span>
            <span class="min-w-0">
              <span class="block truncate text-[13px] font-semibold leading-4 text-chrome-200">
                {{ def.label }}
              </span>
              <span class="block truncate text-[12px] leading-4 text-chrome-400">
                {{ def.description }}
              </span>
            </span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
