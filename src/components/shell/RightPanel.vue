<script setup lang="ts">
import { computed } from 'vue'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import { getElementDefinition } from '@/registry'
import type { RightTab } from '@/types'
import ElementIcon from '@/components/icons/ElementIcon.vue'
import ElementConfig from '@/components/config/ElementConfig.vue'
import FormSettingsPanel from '@/components/config/FormSettingsPanel.vue'
import ThemePanel from '@/components/config/ThemePanel.vue'
import ExportPanel from '@/components/config/ExportPanel.vue'

const builder = useBuilderStore()
const ui = useUiStore()

const def = computed(() =>
  builder.selected ? getElementDefinition(builder.selected.type) : null,
)

const tabs: { key: RightTab; label: string }[] = [
  { key: 'settings', label: 'Settings' },
  { key: 'theme', label: 'Theme' },
  { key: 'export', label: 'Export' },
]
</script>

<template>
  <aside class="h-full bg-chrome-850 border-l border-chrome-700 flex flex-col overflow-hidden">
    <!-- Selected element: config header + ElementConfig -->
    <template v-if="builder.selected && def">
      <div class="flex items-center gap-2 h-11 px-3 border-b border-chrome-700 shrink-0">
        <span
          class="flex items-center justify-center w-6 h-6 rounded bg-chrome-700 text-accent-400 shrink-0"
        >
          <ElementIcon :icon="def.icon" class="h-4 w-4" />
        </span>
        <span class="text-[13px] font-medium text-chrome-200 whitespace-nowrap">
          {{ def.label }}
        </span>
        <span
          class="min-w-0 truncate font-mono text-[11px] text-chrome-300 bg-chrome-700/70 border border-chrome-600 rounded px-1.5 py-0.5"
          :title="builder.selected.name"
        >
          {{ builder.selected.name }}
        </span>
        <div class="flex-1"></div>
        <button
          class="flex items-center justify-center w-6 h-6 rounded text-chrome-400 hover:text-chrome-200 hover:bg-chrome-700 transition-colors shrink-0"
          title="Deselect"
          @click="builder.selectedId = null"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="flex-1 overflow-y-auto panel-scroll">
        <ElementConfig />
      </div>
    </template>

    <!-- No selection: Settings | Theme | Export tabs -->
    <template v-else>
      <div class="flex items-stretch h-11 border-b border-chrome-700 shrink-0">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="flex-1 text-[12px] font-medium transition-colors border-b-2 -mb-px"
          :class="
            ui.rightTab === tab.key
              ? 'text-chrome-200 border-accent-600'
              : 'text-chrome-400 border-transparent hover:text-chrome-300'
          "
          @click="ui.rightTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>
      <div class="flex-1 overflow-y-auto panel-scroll">
        <FormSettingsPanel v-if="ui.rightTab === 'settings'" />
        <ThemePanel v-else-if="ui.rightTab === 'theme'" />
        <ExportPanel v-else />
      </div>
    </template>
  </aside>
</template>
