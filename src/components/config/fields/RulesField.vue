<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import FieldRow from './FieldRow.vue'

const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const emit = defineEmits<{ 'update:value': [value: unknown] }>()

/** Rules that take a `rule:param` argument */
const PARAM_RULES = new Set([
  'between', 'size', 'digits', 'digits_between',
  'gt', 'gte', 'lt', 'lte', 'regex', 'not_regex', 'in', 'not_in',
  'same', 'different', 'after', 'before', 'after_or_equal',
  'before_or_equal', 'date_format', 'mimes', 'mimetypes', 'dimensions',
])

/** Handled by dedicated controls elsewhere (Required toggle, Min/Max length) — never offered here. */
const EXCLUDED = new Set(['required', 'nullable', 'min', 'max'])

/** "Additional rules" menu, in Vueform Builder's documented order. */
const RULE_LABELS: { value: string; label: string }[] = [
  { value: 'alpha', label: 'Alpha' },
  { value: 'alpha_dash', label: 'Alpha dash' },
  { value: 'alpha_num', label: 'Alpha numeric' },
  { value: 'different', label: 'Different than' },
  { value: 'digits', label: 'Digits (length)' },
  { value: 'digits_between', label: 'Digits between' },
  { value: 'email', label: 'Email' },
  { value: 'gt', label: 'Greater than' },
  { value: 'gte', label: 'Greater than or equal' },
  { value: 'integer', label: 'Integer (no float)' },
  { value: 'lt', label: 'Less than' },
  { value: 'lte', label: 'Less than or equal' },
  { value: 'regex', label: 'Regex' },
  { value: 'not_regex', label: 'Not regex' },
  { value: 'same', label: 'Same as' },
  { value: 'url', label: 'URL' },
  { value: 'uuid', label: 'UUID' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'string', label: 'String' },
  { value: 'array', label: 'Array' },
  { value: 'distinct', label: 'Distinct' },
  { value: 'date', label: 'Date' },
  { value: 'after', label: 'After' },
  { value: 'after_or_equal', label: 'After or equal' },
  { value: 'before', label: 'Before' },
  { value: 'before_or_equal', label: 'Before or equal' },
  { value: 'date_equals', label: 'Date equals' },
  { value: 'date_format', label: 'Date format' },
  { value: 'in', label: 'In' },
  { value: 'not_in', label: 'Not in' },
  { value: 'between', label: 'Between' },
  { value: 'size', label: 'Size' },
]
const RULE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  RULE_LABELS.map((r) => [r.value, r.label]),
)

/** Normalize: 'required|min:2' or ['required','min:2'] → string[] */
const rules = computed<string[]>(() => {
  const v = props.value
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string') return v.split('|').map((s) => s.trim()).filter(Boolean)
  return []
})

function nameOf(rule: string): string {
  return rule.split(':')[0]!
}
function paramOf(rule: string): string {
  const i = rule.indexOf(':')
  return i === -1 ? '' : rule.slice(i + 1)
}
function labelOf(rule: string): string {
  return RULE_LABEL_MAP[nameOf(rule)] ?? nameOf(rule)
}

const activeNames = computed(() => rules.value.map(nameOf))

/** Rules shown/managed here — required/nullable/min/max have their own dedicated controls. */
const visibleRules = computed(() => rules.value.filter((r) => !EXCLUDED.has(nameOf(r))))

/** Rule tokens allowed for this element type (from the registry), minus the ones with dedicated controls. */
const allowedValues = computed(() => {
  const opts = props.field.options ?? []
  return new Set(opts.map((o) => String(o.value)).filter((v) => !EXCLUDED.has(v)))
})

const available = computed(() =>
  RULE_LABELS.filter(
    (r) => allowedValues.value.has(r.value) && !activeNames.value.includes(r.value),
  ),
)

function commit(next: string[]) {
  emit('update:value', next.length ? next : undefined)
}

/* -- inline param editing --------------------------------------------- */

const editing = ref<string | null>(null)
const paramText = ref('')
const paramInput = ref<HTMLInputElement | null>(null)

function openEditor(rule: string) {
  if (!PARAM_RULES.has(nameOf(rule))) return
  editing.value = nameOf(rule)
  paramText.value = paramOf(rule)
  nextTick(() => paramInput.value?.focus())
}

function commitParam() {
  const name = editing.value
  if (!name) return
  const next = rules.value.map((r) =>
    nameOf(r) === name ? (paramText.value.trim() ? `${name}:${paramText.value.trim()}` : name) : r,
  )
  editing.value = null
  commit(next)
}

/* -- add / remove ------------------------------------------------------ */

const menuOpen = ref(false)

function addRule(name: string) {
  menuOpen.value = false
  if (!name || activeNames.value.includes(name)) return
  commit([...rules.value, name])
  if (PARAM_RULES.has(name)) {
    editing.value = name
    paramText.value = ''
    nextTick(() => paramInput.value?.focus())
  }
}

function removeRule(rule: string) {
  if (editing.value === nameOf(rule)) editing.value = null
  commit(rules.value.filter((r) => r !== rule))
}
</script>

<template>
  <FieldRow :label="field.label" :info="field.info" stacked>
    <div class="space-y-1.5">
      <div v-if="visibleRules.length" class="flex flex-wrap gap-1">
        <span
          v-for="rule in visibleRules"
          :key="rule"
          class="inline-flex items-center gap-1 rounded bg-chrome-700 py-0.5 pr-1 pl-2 text-[11px] text-chrome-200"
          :class="PARAM_RULES.has(nameOf(rule)) ? 'cursor-pointer hover:bg-chrome-600' : ''"
          :title="PARAM_RULES.has(nameOf(rule)) ? 'Click to edit parameter' : undefined"
          @click="openEditor(rule)"
        >
          {{ labelOf(rule) }}
          <button
            type="button"
            class="rounded px-0.5 text-[13px] leading-none text-chrome-400 hover:text-red-400"
            title="Remove rule"
            @click.stop="removeRule(rule)"
          >
            &times;
          </button>
        </span>
      </div>
      <p v-else class="py-0.5 text-[12px] text-chrome-400 italic">No additional rules yet</p>

      <div v-if="editing" class="flex items-center gap-1.5">
        <span class="shrink-0 font-mono text-[11px] text-chrome-300">{{ editing }}:</span>
        <input
          ref="paramInput"
          v-model="paramText"
          type="text"
          class="w-full min-w-0 flex-1 rounded border border-chrome-600 bg-chrome-900 px-2 py-0.5 font-mono text-[12px] text-chrome-200 outline-none placeholder:text-chrome-400/60 focus:border-accent-500"
          placeholder="parameter, e.g. 2 or 1,10"
          spellcheck="false"
          @keydown.enter.prevent="commitParam"
          @blur="commitParam"
        />
      </div>

      <div class="relative">
        <button
          type="button"
          class="text-[12px] font-medium text-accent-500 hover:text-accent-400 disabled:cursor-not-allowed disabled:text-chrome-400"
          :disabled="!available.length"
          @click="menuOpen = !menuOpen"
        >
          + Add
        </button>

        <button
          v-if="menuOpen"
          type="button"
          class="fixed inset-0 z-40 cursor-default"
          tabindex="-1"
          aria-hidden="true"
          @click="menuOpen = false"
        />

        <div
          v-if="menuOpen && available.length"
          class="panel-scroll absolute top-full left-0 z-50 mt-1 max-h-64 w-48 overflow-y-auto rounded border border-chrome-600 bg-chrome-800 py-1 shadow-lg"
        >
          <button
            v-for="opt in available"
            :key="opt.value"
            type="button"
            class="block w-full px-2.5 py-1 text-left text-[12px] text-chrome-200 hover:bg-chrome-700"
            @click="addRule(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
    </div>
  </FieldRow>
</template>
