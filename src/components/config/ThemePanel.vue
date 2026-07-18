<script setup lang="ts">
import { ref } from 'vue'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'
import { themePresets, defaultThemeVars } from '@/theme/presets'
import type { ConfigField } from '@/types'
import ColorField from '@/components/config/fields/ColorField.vue'

const builder = useBuilderStore()
const ui = useUiStore()

/* ----------------------------- presets ---------------------------- */

const selectedPreset = ref(0)

function applyPreset() {
  const preset = themePresets[selectedPreset.value]
  if (!preset) return
  builder.resetTheme()
  builder.updateTheme(preset.vars)
}

function reset() {
  builder.resetTheme()
  selectedPreset.value = 0
}

/* ----------------------------- groups ------------------------------ */

interface VarGroup {
  key: string
  label: string
  vars: string[]
}

const groups: VarGroup[] = [
  {
    key: 'colors',
    label: 'Colors',
    vars: [
      'primary', 'primary-darker', 'color-on-primary', 'danger', 'danger-lighter',
      'success', 'success-lighter', 'gray-50', 'gray-100', 'gray-200', 'gray-300',
      'gray-400', 'gray-500', 'gray-600', 'gray-700', 'gray-800', 'gray-900',
    ],
  },
  {
    key: 'fonts',
    label: 'Fonts',
    vars: ['font-size', 'font-size-small', 'line-height', 'letter-spacing'],
  },
  {
    key: 'sizes',
    label: 'Sizes & Spaces',
    vars: ['gutter', 'min-height-input', 'py-input', 'px-input', 'py-btn', 'px-btn'],
  },
  {
    key: 'borders',
    label: 'Borders',
    vars: [
      'border-width-input', 'border-width-btn', 'radius-input', 'radius-btn',
      'radius-checkbox', 'radius-tag', 'ring-width', 'ring-color',
    ],
  },
  {
    key: 'inputs',
    label: 'Inputs',
    vars: [
      'bg-input', 'color-input', 'border-color-input', 'color-placeholder',
      'color-muted', 'bg-disabled', 'bg-passive', 'bg-selected',
    ],
  },
  {
    key: 'controls',
    label: 'Controls',
    vars: ['checkbox-size', 'toggle-width', 'toggle-height', 'slider-height', 'slider-handle-size'],
  },
]

/* ----------------------------- helpers ----------------------------- */

function collapsed(key: string): boolean {
  return !!ui.collapsedSections[`theme.${key}`]
}

function varValue(name: string): string {
  return builder.theme[name] ?? defaultThemeVars[name] ?? ''
}

function isColor(name: string): boolean {
  const v = varValue(name)
  return v.startsWith('#') || v.startsWith('rgba') || v.startsWith('rgb')
}

function humanize(name: string): string {
  const label = name.replace(/-/g, ' ')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function colorFieldFor(name: string): ConfigField {
  return { key: name, type: 'color', label: humanize(name) }
}

function setVar(name: string, value: unknown) {
  const v = String(value ?? '').trim()
  if (!v) return
  builder.updateTheme({ [name]: v })
}

function onTextChange(name: string, e: Event) {
  setVar(name, (e.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="text-[13px]">
    <!-- Preset selector -->
    <div class="flex items-center gap-2 px-3 py-3 border-b border-chrome-700">
      <label class="text-[12px] text-chrome-300 shrink-0">Preset</label>
      <select
        v-model="selectedPreset"
        class="flex-1 min-w-0 bg-chrome-900 border border-chrome-600 rounded px-2 py-1.5 text-[12px] text-chrome-200 focus:outline-none focus:border-accent-600"
        @change="applyPreset"
      >
        <option v-for="(preset, i) in themePresets" :key="preset.label" :value="i">
          {{ preset.label }}
        </option>
      </select>
      <button
        class="flex items-center justify-center w-7 h-7 rounded text-chrome-400 hover:text-chrome-200 hover:bg-chrome-700 transition-colors shrink-0"
        title="Reset theme to defaults"
        @click="reset"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 4v5h5" />
        </svg>
      </button>
    </div>

    <!-- Variable groups -->
    <section v-for="group in groups" :key="group.key" class="border-b border-chrome-700">
      <button
        class="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-chrome-800/60 transition-colors"
        @click="ui.toggleSection(`theme.${group.key}`)"
      >
        <span class="text-[11px] font-semibold uppercase tracking-wider text-chrome-300">
          {{ group.label }}
        </span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"
          class="text-chrome-400 transition-transform"
          :class="collapsed(group.key) ? '-rotate-90' : ''"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div v-show="!collapsed(group.key)" class="px-3 pb-3 space-y-2">
        <template v-for="name in group.vars" :key="name">
          <ColorField
            v-if="isColor(name)"
            :field="colorFieldFor(name)"
            :value="varValue(name)"
            :schema="builder.theme"
            @update:value="(v: unknown) => setVar(name, v)"
          />
          <div v-else class="flex items-center justify-between gap-3">
            <label class="text-[12px] text-chrome-300 truncate" :title="`--vf-${name}`">
              {{ humanize(name) }}
            </label>
            <input
              type="text"
              :value="varValue(name)"
              class="w-24 shrink-0 bg-chrome-900 border border-chrome-600 rounded px-2 py-1 text-[12px] text-chrome-200 text-right font-mono focus:outline-none focus:border-accent-600"
              @change="onTextChange(name, $event)"
            />
          </div>
        </template>
      </div>
    </section>
  </div>
</template>
