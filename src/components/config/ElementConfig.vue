<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import type { ConfigField, ConfigFieldType, ConfigSection } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import { getElementDefinition } from '@/registry'
import { getPath, setPath } from '@/logic/paths'

import TextField from './fields/TextField.vue'
import NumberField from './fields/NumberField.vue'
import TextareaField from './fields/TextareaField.vue'
import SelectField from './fields/SelectField.vue'
import ToggleField from './fields/ToggleField.vue'
import TristateField from './fields/TristateField.vue'
import RadiogroupField from './fields/RadiogroupField.vue'
import CheckboxField from './fields/CheckboxField.vue'
import ColorField from './fields/ColorField.vue'
import ItemsField from './fields/ItemsField.vue'
import ColumnsField from './fields/ColumnsField.vue'
import RulesField from './fields/RulesField.vue'
import ConditionsField from './fields/ConditionsField.vue'
import AttrsField from './fields/AttrsField.vue'
import DefaultField from './fields/DefaultField.vue'
import RequiredToggleField from './fields/RequiredToggleField.vue'
import MinLengthField from './fields/MinLengthField.vue'
import MaxLengthField from './fields/MaxLengthField.vue'
import DataSourceField from './fields/DataSourceField.vue'

const builder = useBuilderStore()
const ui = useUiStore()

const el = computed(() => builder.selected)
const def = computed(() => (el.value ? getElementDefinition(el.value.type) : null))

const fieldComponents: Record<ConfigFieldType, Component> = {
  text: TextField,
  number: NumberField,
  textarea: TextareaField,
  select: SelectField,
  toggle: ToggleField,
  tristate: TristateField,
  radiogroup: RadiogroupField,
  checkbox: CheckboxField,
  color: ColorField,
  items: ItemsField,
  columns: ColumnsField,
  rules: RulesField,
  conditions: ConditionsField,
  attrs: AttrsField,
  default: DefaultField,
  requiredToggle: RequiredToggleField,
  minLength: MinLengthField,
  maxLength: MaxLengthField,
  dataSource: DataSourceField,
}

function sectionKey(section: ConfigSection): string {
  return `${el.value?.type}.${section.key}`
}

function isCollapsed(section: ConfigSection): boolean {
  return !!ui.collapsedSections[sectionKey(section)]
}

function visibleFields(section: ConfigSection): ConfigField[] {
  const schema = el.value?.schema ?? {}
  return section.fields.filter((f) => !f.visible || f.visible(schema))
}

function fieldValue(field: ConfigField): unknown {
  if (!el.value) return undefined
  if (field.key === 'name') return el.value.name
  const v = getPath(el.value.schema, field.key)
  // `submit` defaults to true in Vueform — reflect the effective value
  if (field.key === 'submit' && v === undefined) return true
  return v
}

function onUpdate(field: ConfigField, v: unknown) {
  const current = el.value
  if (!current) return

  if (field.key === 'name') {
    if (typeof v === 'string' && v.trim()) builder.renameElement(current.id, v)
    return
  }

  // Dot-path aware write: apply the change to a clone, then patch the
  // top-level key so updateSchema's undefined-deletes semantics work for
  // nested keys too (addons.before, labels.on, controls.sort, buttons.next…).
  const rootKey = field.key.split('.')[0]!
  const clone = JSON.parse(JSON.stringify(current.schema)) as Record<string, unknown>
  setPath(clone, field.key, v)
  builder.updateSchema(current.id, { [rootKey]: clone[rootKey] })
}
</script>

<template>
  <div v-if="el && def" class="text-[13px]">
    <section v-for="section in def.sections" :key="section.key">
      <button
        type="button"
        class="flex w-full items-center justify-between border-b border-chrome-700 px-3 py-2.5 text-left select-none"
        @click="ui.toggleSection(sectionKey(section))"
      >
        <span class="text-[11px] font-semibold tracking-wide text-chrome-300 uppercase">
          {{ section.label }}
        </span>
        <svg
          viewBox="0 0 16 16"
          class="h-3 w-3 text-chrome-400 transition-transform duration-150"
          :class="isCollapsed(section) ? '-rotate-90' : ''"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      <div
        v-if="!isCollapsed(section)"
        class="space-y-2.5 border-b border-chrome-700 px-3 py-3"
      >
        <template v-for="field in visibleFields(section)" :key="`${field.type}:${field.key}`">
          <div v-if="field.heading" class="pt-1 text-[10px] font-semibold tracking-wide text-chrome-500 uppercase first:pt-0">
            {{ field.heading }}
          </div>
          <component
            :is="fieldComponents[field.type]"
            :field="field"
            :value="fieldValue(field)"
            :schema="el.schema"
            :element="el"
            @update:value="onUpdate(field, $event)"
          />
        </template>
        <p
          v-if="!visibleFields(section).length"
          class="text-[12px] text-chrome-400 italic"
        >
          No options available
        </p>
      </div>
    </section>
  </div>
</template>
