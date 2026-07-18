<script setup lang="ts">
import { computed } from 'vue'
import type { LeftTab } from '@/types'
import { useUiStore } from '@/stores/ui'
import ElementList from '@/components/shell/ElementList.vue'
import TreeView from '@/components/shell/TreeView.vue'

const ui = useUiStore()

const tabs: { key: LeftTab; label: string }[] = [
  { key: 'elements', label: 'Elements' },
  { key: 'tree', label: 'Tree' },
]

const searchPlaceholder = computed(() =>
  ui.leftTab === 'elements' ? 'Search elements' : 'Search tree',
)
</script>

<template>
  <aside
    class="flex min-h-0 flex-col border-r border-chrome-700 bg-chrome-850"
  >
    <!-- Tab bar -->
    <div class="flex shrink-0 border-b border-chrome-700">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="-mb-px flex-1 border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors"
        :class="
          ui.leftTab === tab.key
            ? 'border-accent-500 text-white'
            : 'border-transparent text-chrome-400 hover:text-chrome-200'
        "
        @click="ui.leftTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- Search -->
    <div class="shrink-0 px-3 py-2.5">
      <div class="relative">
        <svg
          viewBox="0 0 24 24"
          class="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-chrome-400"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20.5 20.5-4.2-4.2" />
        </svg>
        <input
          :value="ui.search"
          type="text"
          :placeholder="searchPlaceholder"
          class="h-8 w-full rounded border border-chrome-700 bg-chrome-800 pl-8 pr-2.5 text-[13px] text-chrome-200 outline-none transition-colors placeholder:text-chrome-400 focus:border-accent-600"
          @input="ui.search = ($event.target as HTMLInputElement).value"
        />
      </div>
    </div>

    <!-- Body -->
    <div class="panel-scroll min-h-0 flex-1 overflow-y-auto">
      <ElementList v-if="ui.leftTab === 'elements'" />
      <TreeView v-else />
    </div>
  </aside>
</template>
