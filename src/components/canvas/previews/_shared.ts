import { computed } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'

/** Shared props contract for canvas element previews */
export interface PreviewProps {
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '')

/**
 * Common schema accessors for field previews: label/info/placeholder,
 * decorators, addons, disabled/readonly and the currently displayed value.
 */
export function useFieldPreview(props: PreviewProps) {
  const builder = useBuilderStore()
  const s = computed(() => props.element.schema)
  const addons = computed(() => (s.value.addons ?? {}) as Record<string, unknown>)
  return {
    s,
    label: computed(
      () => str(s.value.label) || (builder.settings.forceLabels === 'on' ? props.element.name : ''),
    ),
    info: computed(() => str(s.value.info)),
    placeholder: computed(() => str(s.value.placeholder)),
    description: computed(() => str(s.value.description)),
    before: computed(() => str(s.value.before)),
    between: computed(() => str(s.value.between)),
    after: computed(() => str(s.value.after)),
    addonBefore: computed(() => str(addons.value.before)),
    addonAfter: computed(() => str(addons.value.after)),
    disabled: computed(() => !!s.value.disabled),
    readonly: computed(() => !!s.value.readonly),
    firstError: computed(() => props.errors?.[0] ?? ''),
    /** Value shown in the control: live value in live mode, schema default in editor mode */
    current: computed(() => (props.live ? props.value : s.value.default)),
    /** 'top' (default, stacked) or 'left' (label beside the control) */
    labelPosition: computed<LabelPosition>(() => (s.value.labelPosition === 'left' ? 'left' : 'top')),
  }
}

export type LabelPosition = 'top' | 'left'

/**
 * Outer wrapper class for a field preview's {label, control, description,
 * error} stack. 'top' (default) stacks everything vertically, unchanged
 * from the original single-column layout. 'left' places the label in a
 * fixed-width column beside the control.
 */
export function fieldWrapperClass(position: LabelPosition): string {
  return position === 'left' ? 'flex items-start gap-3' : 'space-y-1'
}

/** Label element class for the given position — a shrink-proof column when 'left'. */
export function fieldLabelClass(position: LabelPosition): string {
  return position === 'left' ? 'w-32 shrink-0 pt-1.5' : ''
}

/** Wraps the control + description + error block; only meaningful for 'left' (needs to fill the remaining width). */
export function fieldBodyClass(position: LabelPosition): string {
  return position === 'left' ? 'min-w-0 flex-1 space-y-1' : 'space-y-1'
}

/** Style of the bordered input row container */
export function rowStyle(disabled: boolean): Record<string, string> {
  return {
    background: disabled ? 'var(--vf-bg-disabled)' : 'var(--vf-bg-input)',
    borderWidth: 'var(--vf-border-width-input)',
    borderStyle: 'solid',
    borderColor: 'var(--vf-border-color-input)',
    borderRadius: 'var(--vf-radius-input)',
    minHeight: 'var(--vf-min-height-input)',
  }
}

/** Style applied to the actual text control inside the row */
export const controlStyle: Record<string, string> = {
  padding: 'var(--vf-py-input) var(--vf-px-input)',
  fontSize: 'var(--vf-font-size)',
  lineHeight: 'var(--vf-line-height)',
  letterSpacing: 'var(--vf-letter-spacing)',
  color: 'var(--vf-color-input)',
}

/** Gray addon segment rendered inside the input row */
export const addonStyle: Record<string, string> = {
  background: 'var(--vf-gray-100)',
  color: 'var(--vf-color-muted)',
  fontSize: 'var(--vf-font-size-small)',
}

/** Muted 13px-ish text (decorators, description) */
export const mutedStyle: Record<string, string> = {
  fontSize: 'var(--vf-font-size-small)',
  color: 'var(--vf-color-muted)',
}

/** Field label style (14px medium handled via class) */
export const labelStyle: Record<string, string> = {
  fontSize: '0.875rem',
  color: 'var(--vf-color-input)',
}

/** Error message style */
export const errorStyle: Record<string, string> = {
  fontSize: 'var(--vf-font-size-small)',
  color: 'var(--vf-danger)',
}
