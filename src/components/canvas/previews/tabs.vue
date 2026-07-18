<script setup lang="ts">
import { computed, ref, defineAsyncComponent } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'

const FormRenderer = defineAsyncComponent(() => import('../FormRenderer.vue'))

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
  data?: Record<string, unknown>
  allErrors?: Record<string, string[]>
}>()

const emit = defineEmits<{
  (e: 'update:value', value: unknown): void
  (e: 'update', name: string, value: unknown): void
}>()

const builder = useBuilderStore()

const tabs = computed(() =>
  (props.element.children ?? []).filter((c) => c.type === 'tab'),
)

const activeId = ref<string | null>(null)
const activeTab = computed<BuilderElement | undefined>(
  () => tabs.value.find((t) => t.id === activeId.value) ?? tabs.value[0],
)

function tabLabel(tab: BuilderElement): string {
  return String(tab.schema.label ?? '') || tab.name
}

function switchTab(tab: BuilderElement) {
  activeId.value = tab.id
}

/** Editor only: double-click selects the tab element for configuration. */
function selectTab(tab: BuilderElement) {
  if (!props.live) builder.selectedId = tab.id
}

function onChildUpdate(name: string, value: unknown) {
  emit('update', name, value)
}
</script>

<template>
  <div>
    <div
      v-if="tabs.length === 0"
      class="rounded-md border border-dashed px-3 py-6 text-center text-[13px]"
      :style="{ borderColor: 'var(--vf-gray-300)', color: 'var(--vf-color-muted)' }"
    >
      No tabs yet
    </div>

    <template v-else>
      <div
        class="mb-4 flex flex-wrap gap-1 border-b"
        :style="{ borderColor: 'var(--vf-gray-200)' }"
      >
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="-mb-px px-3 py-2 text-[14px] font-medium transition-colors"
          :style="
            activeTab && tab.id === activeTab.id
              ? {
                  color: 'var(--vf-primary)',
                  borderBottom: '2px solid var(--vf-primary)',
                }
              : {
                  color: 'var(--vf-color-muted)',
                  borderBottom: '2px solid transparent',
                }
          "
          @click.stop="switchTab(tab)"
          @dblclick.stop="selectTab(tab)"
        >{{ tabLabel(tab) }}</button>
      </div>

      <template v-if="activeTab">
        <div
          v-if="(activeTab.children ?? []).length === 0 && !live"
          class="rounded-md border border-dashed px-3 py-6 text-center text-[13px]"
          :style="{ borderColor: 'var(--vf-gray-300)', color: 'var(--vf-color-muted)' }"
        >
          Drop elements here
        </div>
        <FormRenderer
          v-else
          :key="activeTab.id"
          :elements="activeTab.children ?? []"
          :live="live"
          :data="data ?? {}"
          :errors="allErrors ?? {}"
          @update="onChildUpdate"
        />
      </template>
    </template>
  </div>
</template>
