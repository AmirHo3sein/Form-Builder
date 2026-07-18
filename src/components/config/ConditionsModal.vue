<script setup lang="ts">
/**
 * Reusable "Conditions" modal — matches Vueform Builder's per-field/per-rule
 * conditions editor: a visual AND/OR builder tab plus a raw-expression tab.
 *
 * Internal model: `groups: { tuples: Tuple[] }[]`. Tuples within a group are
 * ANDed; groups are alternatives ("+ OR"). Serialization mirrors
 * `src/logic/conditions.ts`'s format exactly (see serializeGroups/parseGroups
 * below) so values written here evaluate identically via evaluateConditions.
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { getElementDefinition } from '@/registry'
import { EXPRESSION_CHEAT_SHEET } from '@/logic/expressions'
import ElementIcon from '@/components/icons/ElementIcon.vue'

const props = defineProps<{
  modelValue: unknown
  open: boolean
  subtitle: string
  excludeElementId?: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  save: [value: unknown]
}>()

const builder = useBuilderStore()

/* ------------------------------------------------------------------ */
/* Operators                                                           */
/* ------------------------------------------------------------------ */

const OPERATORS = [
  { value: 'empty', label: 'is empty' },
  { value: 'not_empty', label: 'is not empty' },
  { value: '==', label: 'is equal to' },
  { value: '!=', label: 'is not equal to' },
  { value: '>', label: '> than' },
  { value: '>=', label: '>= than' },
  { value: '<', label: '< than' },
  { value: '<=', label: '<= than' },
  { value: '^', label: 'starts with' },
  { value: '$', label: 'ends with' },
  { value: '*', label: 'contains' },
  { value: 'in', label: 'is in' },
  { value: 'not_in', label: 'is not in' },
] as const

const OP_KEYS = new Set(OPERATORS.map((o) => o.value))
const NO_VALUE_OPS = new Set(['empty', 'not_empty'])
const LIST_OPS = new Set(['in', 'not_in'])

/* ------------------------------------------------------------------ */
/* Builder tab model                                                   */
/* ------------------------------------------------------------------ */

interface Tuple {
  field: string
  operator: string
  value: string
}

interface Group {
  tuples: Tuple[]
}

function emptyTuple(): Tuple {
  return { field: '', operator: '==', value: '' }
}

function display(v: unknown): string {
  if (Array.isArray(v)) return v.map(String).join(', ')
  return v == null ? '' : String(v)
}

function coerce(raw: string): unknown {
  const s = raw.trim()
  if (s === 'true') return true
  if (s === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s)
  return s
}

/** Inverse of tupleToArray — mirrors conditions.ts's evaluateTuple parsing rules. */
function arrayToTuple(entry: unknown[]): Tuple {
  const field = typeof entry[0] === 'string' ? entry[0] : ''
  if (entry.length <= 1) return { field, operator: 'not_empty', value: '' }
  const second = entry[1]
  if (second === 'empty' || second === 'not_empty') {
    return { field, operator: second, value: '' }
  }
  if (entry.length < 3 || !OP_KEYS.has(String(second) as (typeof OPERATORS)[number]['value'])) {
    return { field, operator: '==', value: display(second) }
  }
  return { field, operator: String(second), value: display(entry[2]) }
}

function tupleToArray(t: Tuple): unknown[] {
  if (t.operator === 'empty' || t.operator === 'not_empty') return [t.field, t.operator]
  if (LIST_OPS.has(t.operator)) {
    const arr = t.value.split(',').map((s) => s.trim()).filter((s) => s !== '').map(coerce)
    return [t.field, t.operator, arr]
  }
  return [t.field, t.operator, coerce(t.value)]
}

/** Parse a conditions array (per conditions.ts's shape) into UI groups. */
function parseGroups(value: unknown): Group[] {
  if (!Array.isArray(value)) return []
  const groups: Group[] = []
  for (const entry of value) {
    if (!Array.isArray(entry) || entry.length === 0) continue
    if (Array.isArray(entry[0])) {
      const tuples = entry.filter((t): t is unknown[] => Array.isArray(t)).map(arrayToTuple)
      if (tuples.length) groups.push({ tuples })
    } else {
      groups.push({ tuples: [arrayToTuple(entry)] })
    }
  }
  return groups
}

/**
 * Serialize UI groups back into conditions.ts's shape:
 *  - a single group's tuples become a flat AND array (plain tuples).
 *  - with multiple groups, each group becomes one top-level entry: a bare
 *    tuple when the group has exactly one condition, or an array-of-tuples
 *    (OR) entry when it has more than one — exactly the nesting
 *    evaluateEntry()/evaluateConditions() expect.
 */
function serializeGroups(groups: Group[]): unknown {
  const nonEmpty = groups
    .map((g) => ({ tuples: g.tuples.filter((t) => t.field) }))
    .filter((g) => g.tuples.length > 0)
  if (nonEmpty.length === 0) return undefined
  if (nonEmpty.length === 1) {
    return nonEmpty[0]!.tuples.map(tupleToArray)
  }
  return nonEmpty.map((g) => {
    const arr = g.tuples.map(tupleToArray)
    return arr.length === 1 ? arr[0] : arr
  })
}

/* ------------------------------------------------------------------ */
/* Field tree (for the Field picker dropdown)                          */
/* ------------------------------------------------------------------ */

interface TreeRow {
  id: string
  name: string
  type: string
  depth: number
  selectable: boolean
}

function flattenTree(list: BuilderElement[], depth: number, excludeId?: string): TreeRow[] {
  const rows: TreeRow[] = []
  for (const el of list) {
    if (el.id === excludeId) continue
    const def = getElementDefinition(el.type)
    rows.push({ id: el.id, name: el.name, type: el.type, depth, selectable: !def?.container })
    if (el.children?.length) rows.push(...flattenTree(el.children, depth + 1, excludeId))
  }
  return rows
}

const fieldRows = computed(() => flattenTree(builder.tree, 0, props.excludeElementId))

/* ------------------------------------------------------------------ */
/* State                                                                */
/* ------------------------------------------------------------------ */

const groups = ref<Group[]>([])
const exprText = ref('')
const activeTab = ref<'builder' | 'expression'>('builder')
const cheatOpen = ref(false)
const openPicker = ref<string | null>(null)

let initialSnapshot: { groups: Group[]; exprText: string; activeTab: 'builder' | 'expression' } = {
  groups: [],
  exprText: '',
  activeTab: 'builder',
}

function loadFromValue() {
  if (typeof props.modelValue === 'string') {
    groups.value = []
    exprText.value = props.modelValue
    activeTab.value = props.modelValue.trim() ? 'expression' : 'builder'
  } else {
    groups.value = parseGroups(props.modelValue)
    exprText.value = ''
    activeTab.value = 'builder'
  }
  initialSnapshot = {
    groups: JSON.parse(JSON.stringify(groups.value)),
    exprText: exprText.value,
    activeTab: activeTab.value,
  }
  openPicker.value = null
  cheatOpen.value = false
}

watch(
  () => props.open,
  (v) => {
    if (v) loadFromValue()
  },
  { immediate: true },
)

/* ------------------------------------------------------------------ */
/* Builder tab actions                                                  */
/* ------------------------------------------------------------------ */

function addAnd() {
  if (!groups.value.length) groups.value.push({ tuples: [emptyTuple()] })
  else groups.value[groups.value.length - 1]!.tuples.push(emptyTuple())
}

function addOr() {
  groups.value.push({ tuples: [emptyTuple()] })
}

function removeTuple(gi: number, ti: number) {
  const group = groups.value[gi]
  if (!group) return
  const key = pickerKey(gi, ti)
  group.tuples.splice(ti, 1)
  if (group.tuples.length === 0) groups.value.splice(gi, 1)
  if (openPicker.value === key) openPicker.value = null
}

function onOperatorChange(tuple: Tuple) {
  if (NO_VALUE_OPS.has(tuple.operator)) tuple.value = ''
}

function pickerKey(gi: number, ti: number): string {
  return `${gi}:${ti}`
}

function toggleFieldPicker(gi: number, ti: number) {
  const key = pickerKey(gi, ti)
  openPicker.value = openPicker.value === key ? null : key
}

function selectField(gi: number, ti: number, name: string) {
  const t = groups.value[gi]?.tuples[ti]
  if (t) t.field = name
  openPicker.value = null
}

/** Close the field picker on any click outside a picker wrapper. */
function handleDocMousedown(e: MouseEvent) {
  if (!openPicker.value) return
  const target = e.target as HTMLElement
  if (!target.closest('[data-field-picker]')) openPicker.value = null
}

onMounted(() => document.addEventListener('mousedown', handleDocMousedown))
onUnmounted(() => document.removeEventListener('mousedown', handleDocMousedown))

/* ------------------------------------------------------------------ */
/* Footer actions                                                       */
/* ------------------------------------------------------------------ */

function onReset() {
  groups.value = JSON.parse(JSON.stringify(initialSnapshot.groups))
  exprText.value = initialSnapshot.exprText
  activeTab.value = initialSnapshot.activeTab
  openPicker.value = null
}

function onCancel() {
  emit('update:open', false)
}

function onSave() {
  const value =
    activeTab.value === 'expression' && exprText.value.trim()
      ? exprText.value
      : serializeGroups(groups.value)
  emit('save', value)
  emit('update:open', false)
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" @click.self="onCancel">
      <div class="flex max-h-[80vh] w-[520px] flex-col rounded-lg bg-chrome-850 shadow-2xl">
        <!-- Header -->
        <div class="flex items-start justify-between border-b border-chrome-700 px-4 py-3">
          <div class="min-w-0">
            <h2 class="text-[15px] font-semibold text-chrome-100">Conditions</h2>
            <p class="truncate text-[12px] text-chrome-400">{{ subtitle }}</p>
          </div>
          <button
            type="button"
            class="shrink-0 rounded p-1 text-chrome-400 hover:bg-chrome-700 hover:text-chrome-200"
            title="Close"
            @click="onCancel"
          >
            <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        <!-- Tabs -->
        <div class="flex gap-4 border-b border-chrome-700 px-4">
          <button
            type="button"
            class="border-b-2 py-2 text-[12.5px] font-medium transition-colors"
            :class="activeTab === 'builder' ? 'border-accent-500 text-accent-500' : 'border-transparent text-chrome-400 hover:text-chrome-200'"
            @click="activeTab = 'builder'"
          >
            Conditions builder
          </button>
          <button
            type="button"
            class="border-b-2 py-2 text-[12.5px] font-medium transition-colors"
            :class="activeTab === 'expression' ? 'border-accent-500 text-accent-500' : 'border-transparent text-chrome-400 hover:text-chrome-200'"
            @click="activeTab = 'expression'"
          >
            Expression
          </button>
        </div>

        <!-- Body -->
        <div class="panel-scroll flex-1 overflow-y-auto p-3.5">
          <template v-if="activeTab === 'builder'">
            <p v-if="!groups.length" class="mb-1 py-1 text-[12px] italic text-chrome-400">
              No conditions yet
            </p>

            <div v-for="(group, gi) in groups" :key="gi">
              <div v-if="gi > 0" class="my-2.5 flex items-center gap-2">
                <div class="h-px flex-1 bg-chrome-700" />
                <span class="text-[10px] font-semibold tracking-wide text-accent-500">OR</span>
                <div class="h-px flex-1 bg-chrome-700" />
              </div>

              <div
                class="space-y-1.5"
                :class="group.tuples.length > 1 ? 'border-l-2 border-chrome-700 pl-2.5' : ''"
              >
                <div
                  v-for="(tuple, ti) in group.tuples"
                  :key="ti"
                  class="space-y-1 rounded border border-chrome-700 bg-chrome-900/40 p-1.5"
                >
                  <div class="flex items-center gap-1">
                    <div class="relative w-0 flex-1" data-field-picker>
                      <button
                        type="button"
                        class="w-full truncate rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-left text-[12px] outline-none hover:border-chrome-400 focus:border-accent-500"
                        :class="tuple.field ? 'text-chrome-200' : 'text-chrome-400'"
                        @click="toggleFieldPicker(gi, ti)"
                      >
                        {{ tuple.field || 'Field' }}
                      </button>
                      <div
                        v-if="openPicker === pickerKey(gi, ti)"
                        class="panel-scroll absolute left-0 top-full z-10 mt-1 max-h-56 w-64 overflow-y-auto rounded border border-chrome-600 bg-chrome-900 shadow-xl"
                      >
                        <template v-if="fieldRows.length">
                          <div
                            v-for="row in fieldRows"
                            :key="row.id"
                            :style="{ paddingLeft: `${8 + row.depth * 12}px` }"
                            class="flex items-center gap-1.5 py-1 pr-2 text-[12px]"
                            :class="row.selectable ? 'cursor-pointer text-chrome-200 hover:bg-chrome-800' : 'cursor-default font-semibold text-chrome-400'"
                            @click="row.selectable && selectField(gi, ti, row.name)"
                          >
                            <ElementIcon :icon="row.type" class="h-3.5 w-3.5 shrink-0" />
                            <span class="truncate">{{ row.name }}</span>
                          </div>
                        </template>
                        <p v-else class="px-2 py-2 text-[12px] italic text-chrome-400">
                          No fields available
                        </p>
                      </div>
                    </div>

                    <select
                      v-model="tuple.operator"
                      class="w-[126px] shrink-0 cursor-pointer rounded border border-chrome-600 bg-chrome-900 px-1.5 py-1 text-[12px] text-chrome-200 outline-none focus:border-accent-500"
                      @change="onOperatorChange(tuple)"
                    >
                      <option v-for="op in OPERATORS" :key="op.value" :value="op.value">
                        {{ op.label }}
                      </option>
                    </select>

                    <button
                      type="button"
                      class="shrink-0 rounded px-1 text-[14px] leading-none text-chrome-400 hover:text-red-400"
                      title="Remove condition"
                      @click="removeTuple(gi, ti)"
                    >
                      &times;
                    </button>
                  </div>

                  <input
                    v-if="!NO_VALUE_OPS.has(tuple.operator)"
                    v-model="tuple.value"
                    type="text"
                    class="w-full rounded border border-chrome-600 bg-chrome-900 px-2 py-1 text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
                    :placeholder="LIST_OPS.has(tuple.operator) ? 'value1, value2, …' : 'Value'"
                    spellcheck="false"
                  />
                </div>
              </div>
            </div>

            <div class="mt-3 flex items-center gap-4">
              <button type="button" class="text-[12px] font-medium text-accent-500 hover:text-accent-400" @click="addOr">
                + OR
              </button>
              <button type="button" class="text-[12px] font-medium text-accent-500 hover:text-accent-400" @click="addAnd">
                + AND
              </button>
            </div>
          </template>

          <template v-else>
            <textarea
              v-model="exprText"
              rows="6"
              class="w-full resize-y rounded border border-chrome-600 bg-chrome-900 px-2.5 py-2 font-mono text-[12px] leading-relaxed text-chrome-200 outline-none placeholder:text-chrome-500 focus:border-accent-500"
              placeholder="Eg. AGE(birthday) > 18 and create_account == true"
              spellcheck="false"
            />
            <button
              type="button"
              class="mt-2 flex items-center gap-1.5 text-[12px] text-chrome-400 hover:text-chrome-200"
              @click="cheatOpen = !cheatOpen"
            >
              <span class="text-[13px] leading-none">ⓘ</span>
              <span>Expressions cheat sheet</span>
              <svg
                viewBox="0 0 16 16"
                class="h-3 w-3 transition-transform duration-150"
                :class="cheatOpen ? 'rotate-90' : ''"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M6 4l4 4-4 4" />
              </svg>
            </button>
            <pre
              v-if="cheatOpen"
              class="mt-1.5 whitespace-pre-wrap rounded bg-chrome-950 p-2.5 text-[11px] leading-relaxed text-chrome-300"
            >{{ EXPRESSION_CHEAT_SHEET }}</pre>
          </template>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-between border-t border-chrome-700 px-4 py-3">
          <button
            type="button"
            class="rounded bg-accent-600 px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-accent-500"
            @click="onSave"
          >
            Save
          </button>
          <div class="flex items-center gap-3.5">
            <button type="button" class="text-[12.5px] text-chrome-400 hover:text-chrome-200" @click="onReset">
              Reset
            </button>
            <button type="button" class="text-[12.5px] text-chrome-400 hover:text-chrome-200" @click="onCancel">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
