<script setup lang="ts">
import { computed } from 'vue'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import type { ColumnsConfig, ConfigField, FormSettings, TriState } from '@/types'
import TextField from '@/components/config/fields/TextField.vue'
import NumberField from '@/components/config/fields/NumberField.vue'
import SelectField from '@/components/config/fields/SelectField.vue'
import ToggleField from '@/components/config/fields/ToggleField.vue'
import TristateField from '@/components/config/fields/TristateField.vue'
import RadiogroupField from '@/components/config/fields/RadiogroupField.vue'
import CheckboxField from '@/components/config/fields/CheckboxField.vue'
import ColumnsField from '@/components/config/fields/ColumnsField.vue'

const builder = useBuilderStore()
const ui = useUiStore()

const settingsRecord = computed(
  () => builder.settings as unknown as Record<string, unknown>,
)

function up<K extends keyof FormSettings>(key: K, value: FormSettings[K]) {
  builder.updateSettings({ [key]: value } as Partial<FormSettings>)
}

function collapsed(key: string): boolean {
  return !!ui.collapsedSections[`form.${key}`]
}

/* --------------------------- field defs --------------------------- */

const nameField: ConfigField = {
  key: 'name',
  type: 'text',
  label: 'Name',
  info: 'The name of the form. Used as a class name on export (vf-*).',
}
const widthField: ConfigField = {
  key: 'width',
  type: 'number',
  label: 'Preview width',
  min: 200,
  max: 1600,
  info: 'Width of the mobile preview canvas in px.',
}
const fullWidthField: ConfigField = { key: 'fullWidth', type: 'checkbox', label: 'Full' }
const nestingField: ConfigField = {
  key: 'nesting',
  type: 'toggle',
  label: 'Nesting',
  info: 'When enabled, containers export as objects and nest their children\'s data.',
}
const endpointField: ConfigField = {
  key: 'endpoint',
  type: 'text',
  label: 'Endpoint',
  placeholder: 'Endpoint (default)',
  info: 'The URL the form submits to.',
}
const methodField: ConfigField = {
  key: 'method',
  type: 'select',
  label: 'Method',
  options: [
    { value: 'get', label: 'GET' },
    { value: 'post', label: 'POST' },
    { value: 'put', label: 'PUT' },
    { value: 'patch', label: 'PATCH' },
    { value: 'delete', label: 'DELETE' },
  ],
}
const addUniqueIdField: ConfigField = {
  key: 'addUniqueId',
  type: 'toggle',
  label: 'Add unique identifier',
  info: 'Add a unique id to the submitted data.',
}
const liveValidationField: ConfigField = {
  key: 'liveValidation',
  type: 'tristate',
  label: 'Live validation',
  info: 'Validate elements as they change instead of only on submit.',
}
const sizeField: ConfigField = {
  key: 'size',
  type: 'radiogroup',
  label: 'Size',
  options: [
    { value: 'default', label: 'Default' },
    { value: 'sm', label: 'Small' },
    { value: 'md', label: 'Medium' },
    { value: 'lg', label: 'Large' },
  ],
}
const columnsField: ConfigField = {
  key: 'columns',
  type: 'columns',
  label: 'Columns',
  info: 'Default column widths applied to every element.',
}
const forceLabelsField: ConfigField = {
  key: 'forceLabels',
  type: 'tristate',
  label: 'Force labels',
}
const floatPlaceholdersField: ConfigField = {
  key: 'floatPlaceholders',
  type: 'tristate',
  label: 'Float placeholders',
}
const displayErrorsField: ConfigField = {
  key: 'displayErrors',
  type: 'tristate',
  label: 'Display errors',
}
const displayMessagesField: ConfigField = {
  key: 'displayMessages',
  type: 'tristate',
  label: 'Display messages',
}

/* --------------------------- handlers ----------------------------- */

function onName(v: unknown) {
  const name = String(v ?? '').trim()
  if (name) up('name', name)
}
function onWidth(v: unknown) {
  up('width', typeof v === 'number' && !Number.isNaN(v) ? v : null)
}
function setTri(
  key: 'liveValidation' | 'forceLabels' | 'floatPlaceholders' | 'displayErrors' | 'displayMessages',
  v: unknown,
) {
  up(key, (v ?? 'default') as TriState)
}
</script>

<template>
  <div class="text-[13px]">
    <!-- Properties -->
    <section class="border-b border-chrome-700">
      <button
        class="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-chrome-800/60 transition-colors"
        @click="ui.toggleSection('form.properties')"
      >
        <span class="text-[11px] font-semibold uppercase tracking-wider text-chrome-300">Properties</span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"
          class="text-chrome-400 transition-transform"
          :class="collapsed('properties') ? '-rotate-90' : ''"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div v-show="!collapsed('properties')" class="px-3 pb-3 space-y-3">
        <TextField
          :field="nameField"
          :value="builder.settings.name"
          :schema="settingsRecord"
          @update:value="onName"
        />
        <div class="flex items-end gap-3">
          <div class="flex-1 min-w-0">
            <NumberField
              :field="widthField"
              :value="builder.settings.width ?? undefined"
              :schema="settingsRecord"
              @update:value="onWidth"
            />
          </div>
          <div class="shrink-0 pb-0.5">
            <CheckboxField
              :field="fullWidthField"
              :value="builder.settings.fullWidth"
              :schema="settingsRecord"
              @update:value="(v: unknown) => up('fullWidth', Boolean(v))"
            />
          </div>
        </div>
        <ToggleField
          :field="nestingField"
          :value="builder.settings.nesting"
          :schema="settingsRecord"
          @update:value="(v: unknown) => up('nesting', Boolean(v))"
        />
      </div>
    </section>

    <!-- Submission -->
    <section class="border-b border-chrome-700">
      <button
        class="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-chrome-800/60 transition-colors"
        @click="ui.toggleSection('form.submission')"
      >
        <span class="text-[11px] font-semibold uppercase tracking-wider text-chrome-300">Submission</span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"
          class="text-chrome-400 transition-transform"
          :class="collapsed('submission') ? '-rotate-90' : ''"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div v-show="!collapsed('submission')" class="px-3 pb-3 space-y-3">
        <TextField
          :field="endpointField"
          :value="builder.settings.endpoint"
          :schema="settingsRecord"
          @update:value="(v: unknown) => up('endpoint', String(v ?? ''))"
        />
        <SelectField
          :field="methodField"
          :value="builder.settings.method"
          :schema="settingsRecord"
          @update:value="(v: unknown) => up('method', v as FormSettings['method'])"
        />
        <ToggleField
          :field="addUniqueIdField"
          :value="builder.settings.addUniqueId"
          :schema="settingsRecord"
          @update:value="(v: unknown) => up('addUniqueId', Boolean(v))"
        />
      </div>
    </section>

    <!-- Validation -->
    <section class="border-b border-chrome-700">
      <button
        class="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-chrome-800/60 transition-colors"
        @click="ui.toggleSection('form.validation')"
      >
        <span class="text-[11px] font-semibold uppercase tracking-wider text-chrome-300">Validation</span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"
          class="text-chrome-400 transition-transform"
          :class="collapsed('validation') ? '-rotate-90' : ''"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div v-show="!collapsed('validation')" class="px-3 pb-3 space-y-3">
        <TristateField
          :field="liveValidationField"
          :value="builder.settings.liveValidation"
          :schema="settingsRecord"
          @update:value="(v: unknown) => setTri('liveValidation', v)"
        />
      </div>
    </section>

    <!-- Layout -->
    <section class="border-b border-chrome-700">
      <button
        class="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-chrome-800/60 transition-colors"
        @click="ui.toggleSection('form.layout')"
      >
        <span class="text-[11px] font-semibold uppercase tracking-wider text-chrome-300">Layout</span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"
          class="text-chrome-400 transition-transform"
          :class="collapsed('layout') ? '-rotate-90' : ''"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div v-show="!collapsed('layout')" class="px-3 pb-3 space-y-3">
        <RadiogroupField
          :field="sizeField"
          :value="builder.settings.size"
          :schema="settingsRecord"
          @update:value="(v: unknown) => up('size', v as FormSettings['size'])"
        />
        <ColumnsField
          :field="columnsField"
          :value="builder.settings.columns"
          :schema="settingsRecord"
          @update:value="(v: unknown) => up('columns', (v ?? {}) as ColumnsConfig)"
        />
        <TristateField
          :field="forceLabelsField"
          :value="builder.settings.forceLabels"
          :schema="settingsRecord"
          @update:value="(v: unknown) => setTri('forceLabels', v)"
        />
        <TristateField
          :field="floatPlaceholdersField"
          :value="builder.settings.floatPlaceholders"
          :schema="settingsRecord"
          @update:value="(v: unknown) => setTri('floatPlaceholders', v)"
        />
        <TristateField
          :field="displayErrorsField"
          :value="builder.settings.displayErrors"
          :schema="settingsRecord"
          @update:value="(v: unknown) => setTri('displayErrors', v)"
        />
        <TristateField
          :field="displayMessagesField"
          :value="builder.settings.displayMessages"
          :schema="settingsRecord"
          @update:value="(v: unknown) => setTri('displayMessages', v)"
        />
      </div>
    </section>
  </div>
</template>
