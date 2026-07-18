<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement, ColumnsConfig, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

type BpKey = 'default' | 'sm' | 'lg'
type WidthKind = 'container' | 'label' | 'wrapper'

const tabs: { key: BpKey; label: string }[] = [
  { key: 'default', label: 'Default' },
  { key: 'sm', label: 'Tablet' },
  { key: 'lg', label: 'Desktop' },
]

const kinds: { key: WidthKind; label: string }[] = [
  { key: 'container', label: 'Container' },
  { key: 'label', label: 'Label' },
  { key: 'wrapper', label: 'Wrapper' },
]

const quickSizes: { label: string; n: number }[] = [
  { label: '1/4', n: 3 },
  { label: '1/3', n: 4 },
  { label: '1/2', n: 6 },
]

const active = ref<BpKey>('default')

const config = computed<ColumnsConfig>(() =>
  props.value != null && typeof props.value === 'object' ? (props.value as ColumnsConfig) : {},
)

const activeBp = computed(() => config.value[active.value])

const usesDefaults = computed(() => activeBp.value == null || Object.keys(activeBp.value).length === 0)

function widthOf(kind: WidthKind): number | undefined {
  return activeBp.value?.[kind]
}

function commit(next: ColumnsConfig) {
  // Drop empty breakpoint objects; whole config empty → undefined.
  const clean: ColumnsConfig = {}
  for (const key of ['default', 'sm', 'lg'] as const) {
    const bp = next[key]
    if (bp && Object.keys(bp).length > 0) clean[key] = bp
  }
  emit('update:value', Object.keys(clean).length ? clean : undefined)
}

function setWidth(kind: WidthKind, n: number) {
  const bp = { ...(config.value[active.value] ?? {}) }
  if (bp[kind] === n) delete bp[kind] // click again to unset
  else bp[kind] = n
  commit({ ...config.value, [active.value]: bp })
}

function clearBreakpoint() {
  const next = { ...config.value }
  delete next[active.value]
  commit(next)
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info" stacked>
    <div class="space-y-2">
      <div class="flex w-full overflow-hidden rounded border border-chrome-600">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="flex-1 px-1.5 py-1 text-center text-[12px] leading-tight transition-colors not-last:border-r not-last:border-chrome-600"
          :class="
            active === tab.key
              ? 'bg-chrome-700 font-medium text-chrome-200'
              : 'bg-chrome-900 text-chrome-300 hover:bg-chrome-800'
          "
          @click="active = tab.key"
        >
          {{ tab.label }}
          <span
            v-if="config[tab.key] && Object.keys(config[tab.key]!).length"
            class="ml-0.5 inline-block h-1 w-1 rounded-full bg-accent-500 align-middle"
          />
        </button>
      </div>

      <label class="flex cursor-pointer items-center gap-1.5 text-[12px] text-chrome-300">
        <input
          type="checkbox"
          class="h-3 w-3 accent-accent-600"
          :checked="usesDefaults"
          @change="clearBreakpoint()"
        />
        Use defaults
      </label>

      <div class="space-y-0.5">
        <div class="text-[10px] tracking-wide text-chrome-400 uppercase">Quick size</div>
        <div class="flex gap-1">
          <button
            v-for="qs in quickSizes"
            :key="qs.n"
            type="button"
            class="rounded border border-chrome-600 px-2 py-0.5 text-center text-[10px] leading-5 transition-colors"
            :class="
              widthOf('container') === qs.n
                ? 'bg-accent-600 font-semibold text-white'
                : 'bg-chrome-900 text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'
            "
            :title="`Container: ${qs.n}/12`"
            @click="setWidth('container', qs.n)"
          >
            {{ qs.label }}
          </button>
        </div>
      </div>

      <div v-for="kind in kinds" :key="kind.key" class="space-y-0.5">
        <div class="text-[10px] tracking-wide text-chrome-400 uppercase">{{ kind.label }}</div>
        <div class="grid grid-cols-12 gap-px overflow-hidden rounded border border-chrome-600">
          <button
            v-for="n in 12"
            :key="n"
            type="button"
            class="h-5 text-center text-[10px] leading-5 transition-colors"
            :class="
              widthOf(kind.key) === n
                ? 'bg-accent-600 font-semibold text-white'
                : 'bg-chrome-900 text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200'
            "
            :title="`${kind.label}: ${n}/12`"
            @click="setWidth(kind.key, n)"
          >
            {{ n }}
          </button>
        </div>
      </div>
    </div>
  </FieldRow>
</template>
