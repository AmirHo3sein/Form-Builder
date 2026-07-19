<script setup lang="ts">
/**
 * "Data source" editor for select-family elements (select/multiselect/tags):
 * switches between List (the existing visual items editor), JSON (a raw
 * JSON array/object pasted directly into the schema), and Endpoint (fetch
 * options live from a URL, with value/label/data key mapping) — mirrors
 * Vueform's own Country/State selects, which load from e.g.
 * /json/countries.json at runtime.
 *
 * Like RequiredToggleField, this writes several schema keys itself
 * (dataSource, items, itemsJson, endpoint) rather than emitting a single
 * update:value for ElementConfig to patch.
 */
import { computed } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import FieldRow from './FieldRow.vue'
import ItemsField from './ItemsField.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const builder = useBuilderStore()

type Source = 'list' | 'json' | 'endpoint'

const TABS: { key: Source; label: string }[] = [
  { key: 'list', label: 'List' },
  { key: 'json', label: 'JSON' },
  { key: 'endpoint', label: 'Endpoint' },
]

const dataSource = computed<Source>(() => {
  const d = props.schema.dataSource
  return d === 'json' || d === 'endpoint' ? d : 'list'
})

function patch(p: Record<string, unknown>) {
  const id = props.element?.id
  if (!id) return
  builder.updateSchema(id, p)
}

function setSource(source: Source) {
  patch({ dataSource: source === 'list' ? undefined : source })
}

/* -- JSON tab ----------------------------------------------------------- */

const itemsJson = computed(() => (typeof props.schema.itemsJson === 'string' ? props.schema.itemsJson : ''))

const jsonError = computed(() => {
  if (!itemsJson.value.trim()) return null
  try {
    JSON.parse(itemsJson.value)
    return null
  } catch {
    return 'Invalid JSON'
  }
})

function onJsonInput(e: Event) {
  const v = (e.target as HTMLTextAreaElement).value
  patch({ itemsJson: v || undefined })
}

/* -- Endpoint tab --------------------------------------------------------- */

interface EndpointConfig {
  url?: string
  valueKey?: string
  labelKey?: string
  dataKey?: string
  searchParam?: string
}

const endpoint = computed<EndpointConfig>(() => {
  const e = props.schema.endpoint
  return e && typeof e === 'object' && !Array.isArray(e) ? (e as EndpointConfig) : {}
})

function setEndpoint(key: keyof EndpointConfig, v: string) {
  const next = { ...endpoint.value, [key]: v || undefined }
  const hasAny = Object.values(next).some((x) => x !== undefined)
  patch({ endpoint: hasAny ? next : undefined })
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info" stacked>
    <div class="space-y-2.5">
      <div class="flex w-full overflow-hidden rounded border border-chrome-600">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          type="button"
          class="flex-1 px-1.5 py-1 text-center text-[12px] leading-tight transition-colors not-last:border-r not-last:border-chrome-600"
          :class="
            dataSource === tab.key
              ? 'bg-chrome-700 font-medium text-chrome-200'
              : 'bg-chrome-900 text-chrome-300 hover:bg-chrome-800'
          "
          @click="setSource(tab.key)"
        >
          {{ tab.label }}
        </button>
      </div>

      <ItemsField
        v-if="dataSource === 'list'"
        :field="{ key: 'items', type: 'items', label: 'Items' }"
        :value="schema.items"
        :schema="schema"
        :element="element"
        @update:value="(v: unknown) => patch({ items: v })"
      />

      <div v-else-if="dataSource === 'json'" class="space-y-1">
        <textarea
          rows="6"
          class="w-full resize-y rounded border border-chrome-600 bg-chrome-900 px-2 py-1.5 font-mono text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
          placeholder='[{ "value": "us", "label": "United States" }, ...]'
          spellcheck="false"
          :value="itemsJson"
          @input="onJsonInput"
        />
        <p v-if="jsonError" class="text-[11px]" style="color: var(--vf-danger, #ef4444)">{{ jsonError }}</p>
      </div>

      <div v-else class="space-y-2">
        <div class="grid grid-cols-2 gap-1.5">
          <div class="space-y-0.5">
            <div class="text-[10px] tracking-wide text-chrome-400 uppercase">Value key</div>
            <input
              type="text"
              class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
              placeholder="value"
              :value="endpoint.valueKey"
              @input="setEndpoint('valueKey', ($event.target as HTMLInputElement).value)"
            />
          </div>
          <div class="space-y-0.5">
            <div class="text-[10px] tracking-wide text-chrome-400 uppercase">Label key</div>
            <input
              type="text"
              class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
              placeholder="label"
              :value="endpoint.labelKey"
              @input="setEndpoint('labelKey', ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <div class="space-y-0.5">
            <div class="text-[10px] tracking-wide text-chrome-400 uppercase">Data key</div>
            <input
              type="text"
              class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
              placeholder="(empty)"
              :value="endpoint.dataKey"
              @input="setEndpoint('dataKey', ($event.target as HTMLInputElement).value)"
            />
          </div>
          <div class="space-y-0.5">
            <div class="text-[10px] tracking-wide text-chrome-400 uppercase">Search param</div>
            <input
              type="text"
              class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
              placeholder="query"
              :value="endpoint.searchParam"
              @input="setEndpoint('searchParam', ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
        <div class="space-y-0.5">
          <div class="text-[10px] tracking-wide text-chrome-400 uppercase">Endpoint</div>
          <input
            type="text"
            class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
            placeholder="/json/states.json"
            :value="endpoint.url"
            @input="setEndpoint('url', ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>
    </div>
  </FieldRow>
</template>
