<script setup lang="ts">
/**
 * FormRenderer — renders a list of BuilderElements as a 12-column CSS grid.
 *
 * ── Preview component contract (for authors of ./previews/<type>.vue) ──
 * Every preview receives:
 *   props: { element: BuilderElement, live: boolean, value?: unknown, errors?: string[] }
 *   emits: ('update:value', value)  — when its own value changes (live mode)
 * Container previews (container/container2/3/4/list/nestedList/tabs/steps/tab/step)
 * additionally receive:
 *   props: { data: Record<string, unknown>, allErrors: Record<string, string[]> }
 *   emits: ('update', name, value)  — re-emitted from nested elements
 * Containers render children via a recursive FormRenderer
 * (`defineAsyncComponent(() => import('../FormRenderer.vue'))`), forwarding
 * `live`, `:data="data"`, `:errors="allErrors"` and re-emitting its 'update'
 * event as their own ('update', name, value).
 *
 * FormRenderer itself emits ('update', name, value) upward for every value
 * change anywhere in its subtree.
 */
import { computed } from 'vue'
import type { BuilderElement } from '@/types'
import { useUiStore } from '@/stores/ui'
import { useBuilderStore } from '@/stores/builder'
import { evaluateConditionValue } from '@/logic/conditions'
import { resolveColSpan } from '@/logic/columns'
import ElementWrapper from './ElementWrapper.vue'

const props = withDefaults(
  defineProps<{
    elements: BuilderElement[]
    live?: boolean
    data?: Record<string, unknown>
    errors?: Record<string, string[]>
  }>(),
  {
    live: false,
    data: () => ({}),
    errors: () => ({}),
  },
)

const emit = defineEmits<{
  (e: 'update', name: string, value: unknown): void
}>()

const ui = useUiStore()
const builder = useBuilderStore()

/** In live mode, elements hidden by their conditions are not rendered. */
const visible = computed(() =>
  props.live
    ? props.elements.filter((el) => evaluateConditionValue(el.schema.conditions, props.data))
    : props.elements,
)

function colSpan(el: BuilderElement): number {
  return resolveColSpan(el.schema.columns, ui.device, builder.settings.columns)
}
</script>

<template>
  <div
    class="grid grid-cols-12"
    :style="{ columnGap: 'var(--vf-gutter)', rowGap: 'var(--vf-gutter)' }"
  >
    <ElementWrapper
      v-for="el in visible"
      :key="el.id"
      :element="el"
      :live="live"
      :data="data"
      :errors="errors"
      :col-span="colSpan(el)"
      @update="(name, value) => emit('update', name, value)"
    />
  </div>
</template>
