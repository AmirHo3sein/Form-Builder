import type { ThemeVars } from '@/types'

/**
 * Default values for the editable --vf-* theme variables
 * (matching @vueform/vueform's MIT-licensed default theme).
 */
export const defaultThemeVars: ThemeVars = {
  primary: '#07bf9b',
  'primary-darker': '#06ac8b',
  'color-on-primary': '#ffffff',
  danger: '#ef4444',
  'danger-lighter': '#fee2e2',
  success: '#10b981',
  'success-lighter': '#d1fae5',

  'gray-50': '#f9fafb',
  'gray-100': '#f3f4f6',
  'gray-200': '#e5e7eb',
  'gray-300': '#d1d5db',
  'gray-400': '#9ca3af',
  'gray-500': '#6b7280',
  'gray-600': '#4b5563',
  'gray-700': '#374151',
  'gray-800': '#1f2937',
  'gray-900': '#111827',

  'font-size': '1rem',
  'font-size-small': '0.875rem',
  'line-height': '1.5rem',
  'letter-spacing': '0px',
  gutter: '1rem',

  'min-height-input': '2.375rem',
  'py-input': '0.375rem',
  'px-input': '0.75rem',
  'py-btn': '0.375rem',
  'px-btn': '0.875rem',
  'border-width-input': '1px',
  'border-width-btn': '1px',
  'radius-input': '0.25rem',
  'radius-btn': '0.25rem',
  'radius-checkbox': '0.25rem',
  'radius-tag': '0.1875rem',

  'ring-width': '2px',
  'ring-color': '#07bf9b66',

  'bg-input': '#ffffff',
  'color-input': '#1f2937',
  'border-color-input': '#d1d5db',
  'color-placeholder': '#9ca3af',
  'color-muted': '#6b7280',
  'bg-disabled': '#e5e7eb',
  'bg-passive': '#d1d5db',
  'bg-selected': '#f3f4f6',

  'checkbox-size': '1rem',
  'toggle-width': '3rem',
  'toggle-height': '1.25rem',
  'slider-height': '0.375rem',
  'slider-handle-size': '1rem',
}

export interface ThemePresetDef {
  label: string
  vars: ThemeVars
}

export const themePresets: ThemePresetDef[] = [
  { label: 'Vueform', vars: {} },
  {
    label: 'Bootstrap',
    vars: {
      primary: '#0d6efd',
      'primary-darker': '#0b5ed7',
      'ring-color': '#0d6efd40',
      'radius-input': '0.375rem',
      'radius-btn': '0.375rem',
    },
  },
  {
    label: 'Material',
    vars: {
      primary: '#6200ee',
      'primary-darker': '#5000d0',
      'ring-color': '#6200ee40',
      'radius-input': '0.25rem 0.25rem 0 0',
      'border-width-input': '0 0 1px 0',
      'bg-input': '#f3f4f6',
    },
  },
  {
    label: 'Minimal',
    vars: {
      primary: '#111827',
      'primary-darker': '#000000',
      'ring-color': '#11182740',
      'radius-input': '0px',
      'radius-btn': '0px',
    },
  },
]

/** Build the style object applied to the canvas root */
export function themeToCssVars(theme: ThemeVars): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(theme)) {
    out[`--vf-${key}`] = value
  }
  return out
}
