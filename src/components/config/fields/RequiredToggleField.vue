<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BuilderElement, ConfigField } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import FieldRow from './FieldRow.vue'
import ConditionsModal from '../ConditionsModal.vue'

/**
 * Dedicated "Required" on/off toggle + "Edit conditions" row (Vueform
 * Builder's Validation-section UX). Unlike other field components this one
 * writes to TWO schema keys itself (`rules` and `ruleConditions.required`)
 * directly via the store, instead of emitting a single `update:value` for
 * ElementConfig to patch — `value` is ignored.
 */
const props = defineProps<{
  field: ConfigField
  value: unknown
  schema: Record<string, unknown>
  element?: BuilderElement
}>()

const builder = useBuilderStore()

function toRules(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string') return v.split('|').map((s) => s.trim()).filter(Boolean)
  return []
}

/**
 * For boolean-valued elements (single checkbox, toggle) an unchecked value
 * is `false`, which validation.ts's `isEmptyValue` does NOT treat as empty
 * (matching Laravel's own `required` semantics — `false` is a valid,
 * present value). A generic `required` rule therefore never fires for
 * these types. `accepted` is the rule that actually means "must be
 * checked/true", which is what a user toggling "Required" on a checkbox
 * or toggle actually wants — use it instead for those element types.
 */
const BOOLEAN_TYPES = new Set(['checkbox', 'toggle'])
const requiredRuleName = computed(() => (BOOLEAN_TYPES.has(props.element?.type ?? '') ? 'accepted' : 'required'))

const rules = computed(() => toRules(props.schema.rules))
const isRequired = computed(() => rules.value.includes(requiredRuleName.value))

function toggleRequired() {
  const id = props.element?.id
  if (!id) return
  const ruleName = requiredRuleName.value
  const next = isRequired.value
    ? rules.value.filter((r) => r !== ruleName)
    : [ruleName, ...rules.value]
  builder.updateSchema(id, { rules: next.length ? next : undefined })
}

const ruleConditions = computed<Record<string, unknown>>(() => {
  const rc = props.schema.ruleConditions
  return rc && typeof rc === 'object' && !Array.isArray(rc) ? (rc as Record<string, unknown>) : {}
})

const requiredCondition = computed(() => ruleConditions.value[requiredRuleName.value])
const hasCondition = computed(
  () => requiredCondition.value !== undefined && requiredCondition.value !== null,
)

function writeRuleConditions(next: Record<string, unknown>) {
  const id = props.element?.id
  if (!id) return
  const hasKeys = Object.keys(next).length > 0
  builder.updateSchema(id, { ruleConditions: hasKeys ? next : undefined })
}

function onSaveCondition(newValue: unknown) {
  const next = { ...ruleConditions.value }
  const isEmpty =
    newValue == null ||
    (Array.isArray(newValue) && newValue.length === 0) ||
    (typeof newValue === 'string' && !newValue.trim())
  if (isEmpty) delete next[requiredRuleName.value]
  else next[requiredRuleName.value] = newValue
  writeRuleConditions(next)
}

function clearCondition() {
  const next = { ...ruleConditions.value }
  delete next[requiredRuleName.value]
  writeRuleConditions(next)
}

const modalOpen = ref(false)
</script>

<template>
  <div class="space-y-1.5">
    <FieldRow :label="field.label" :info="field.info">
      <button
        type="button"
        role="switch"
        :aria-checked="isRequired"
        class="relative block h-[18px] w-[34px] rounded-full transition-colors duration-150"
        :class="isRequired ? 'bg-accent-600' : 'bg-chrome-600 hover:bg-chrome-400/60'"
        @click="toggleRequired"
      >
        <span
          class="absolute top-[2px] left-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform duration-150"
          :class="isRequired ? 'translate-x-4' : ''"
        />
      </button>
    </FieldRow>

    <div class="flex items-center justify-between gap-2 rounded bg-chrome-850 px-2 py-1.5">
      <span class="truncate text-[12px] text-chrome-400">
        {{ hasCondition ? 'Conditional required rule set' : 'Required rule has no conditions' }}
      </span>
      <div class="flex shrink-0 items-center gap-1">
        <button
          type="button"
          class="text-[12px] font-medium text-accent-500 hover:text-accent-400"
          @click="modalOpen = true"
        >
          Edit
        </button>
        <button
          v-if="hasCondition"
          type="button"
          class="rounded px-1 text-[13px] leading-none text-chrome-400 hover:text-red-400"
          title="Clear condition"
          @click="clearCondition"
        >
          &times;
        </button>
      </div>
    </div>

    <ConditionsModal
      v-model:open="modalOpen"
      :model-value="requiredCondition"
      :subtitle="`${element?.name ?? ''} / required rule`"
      :exclude-element-id="element?.id"
      @save="onSaveCondition"
    />
  </div>
</template>
