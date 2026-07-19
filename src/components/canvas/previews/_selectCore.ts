import { computed, ref, watch, type Ref } from 'vue'
import type { NormalizedItem } from './_items'

/** Where a select/multiselect/tags element's options come from. */
export type DataSource = 'list' | 'json' | 'endpoint'

export interface EndpointConfig {
  url?: string
  /** Property read as each option's value (default 'value') */
  valueKey?: string
  /** Property read as each option's label (default 'label') */
  labelKey?: string
  /** Dot-path to unwrap the response before reading the array (e.g. 'data.items') */
  dataKey?: string
  /** Query-string param name the current search text is sent under */
  searchParam?: string
}

function getAtPath(obj: unknown, path: string): unknown {
  if (!path.trim()) return obj
  let cur: unknown = obj
  for (const part of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[part]
  }
  return cur
}

/** Normalizes a raw array (from list/JSON/endpoint) using explicit value/label keys. */
function normalizeWithKeys(raw: unknown, valueKey: string, labelKey: string): NormalizedItem[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item) => {
    if (item !== null && typeof item === 'object') {
      const o = item as Record<string, unknown>
      const value = String(o[valueKey] ?? o.value ?? o[labelKey] ?? o.label ?? '')
      const label = String(o[labelKey] ?? o.label ?? value)
      return { value, label }
    }
    return { value: String(item), label: String(item) }
  })
}

/** In-memory cache so re-rendering (or two elements sharing an endpoint) doesn't refetch. */
const endpointCache = new Map<string, NormalizedItem[]>()

/**
 * Resolves a select-family element's option list from whichever data source
 * is configured (schema.dataSource: 'list' | 'json' | 'endpoint'), including
 * a real `fetch()` for 'endpoint' with dataKey unwrapping and value/label key
 * mapping — mirrors how Vueform's own demo populates Country/State selects
 * from /json/countries.json.
 */
export function useDataSourceItems(schema: Ref<Record<string, unknown>>) {
  const dataSource = computed<DataSource>(() => {
    const d = schema.value.dataSource
    return d === 'json' || d === 'endpoint' ? d : 'list'
  })

  const trackBy = computed(() => {
    const t = schema.value.trackBy
    return typeof t === 'string' && t.trim() ? t.trim() : 'value'
  })

  const listItems = computed(() => normalizeWithKeys(schema.value.items, trackBy.value, 'label'))

  const jsonResult = computed<{ items: NormalizedItem[]; error: string | null }>(() => {
    const raw = schema.value.itemsJson
    if (typeof raw !== 'string' || !raw.trim()) return { items: [], error: null }
    try {
      const parsed = JSON.parse(raw)
      return { items: normalizeWithKeys(parsed, trackBy.value, 'label'), error: null }
    } catch {
      return { items: [], error: 'Invalid JSON' }
    }
  })

  const endpointConfig = computed<EndpointConfig>(() => {
    const e = schema.value.endpoint
    return e && typeof e === 'object' && !Array.isArray(e) ? (e as EndpointConfig) : {}
  })

  const endpointItems = ref<NormalizedItem[]>([])
  const endpointLoading = ref(false)
  const endpointError = ref<string | null>(null)

  async function fetchEndpoint() {
    const cfg = endpointConfig.value
    const url = cfg.url?.trim()
    if (!url) {
      endpointItems.value = []
      return
    }
    const cacheKey = JSON.stringify(cfg)
    const cached = endpointCache.get(cacheKey)
    if (cached) {
      endpointItems.value = cached
      return
    }
    endpointLoading.value = true
    endpointError.value = null
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Request failed (${res.status})`)
      const json = await res.json()
      const raw = cfg.dataKey ? getAtPath(json, cfg.dataKey) : json
      const items = normalizeWithKeys(raw, cfg.valueKey || 'value', cfg.labelKey || 'label')
      endpointCache.set(cacheKey, items)
      endpointItems.value = items
    } catch (e) {
      endpointError.value = e instanceof Error ? e.message : 'Failed to load options'
      endpointItems.value = []
    } finally {
      endpointLoading.value = false
    }
  }

  watch(
    [dataSource, () => JSON.stringify(endpointConfig.value)],
    () => {
      if (dataSource.value === 'endpoint') void fetchEndpoint()
    },
    { immediate: true },
  )

  const items = computed<NormalizedItem[]>(() => {
    if (dataSource.value === 'json') return jsonResult.value.items
    if (dataSource.value === 'endpoint') return endpointItems.value
    return listItems.value
  })

  const itemsError = computed(() => {
    if (dataSource.value === 'json') return jsonResult.value.error
    if (dataSource.value === 'endpoint') return endpointError.value
    return null
  })

  const itemsLoading = computed(() => dataSource.value === 'endpoint' && endpointLoading.value)

  return { items, itemsLoading, itemsError, dataSource }
}

/**
 * Filters options by a search query. 'strict' matches only options whose
 * label STARTS WITH the query (case-insensitive); the default (loose) mode
 * matches the query anywhere in the label.
 */
export function filterItems(items: NormalizedItem[], query: string, strict: boolean): NormalizedItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return items
  return items.filter((i) => {
    const label = i.label.toLowerCase()
    return strict ? label.startsWith(q) : label.includes(q)
  })
}

/** Caps the number of options actually rendered (undefined/<=0 = no limit). */
export function limitItems(items: NormalizedItem[], limit: unknown): NormalizedItem[] {
  const n = Number(limit)
  return Number.isFinite(n) && n > 0 ? items.slice(0, n) : items
}
