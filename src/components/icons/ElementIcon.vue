<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ icon: string }>()

/**
 * Inline SVG glyphs for every registry icon key. 24x24 viewBox, stroked with
 * currentColor. Values are the inner markup of the <svg> element.
 */
const glyphs: Record<string, string> = {
  text: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M6.5 10.5v3"/>',
  number: '<path d="M9.5 4l-2 16M16.5 4l-2 16M4.5 9h16M3.5 15h16"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7.5 8 5.5 8-5.5"/>',
  phone:
    '<path d="M6.9 3.5c.7 0 2 2.7 2 3.4 0 .9-1.4 1.4-1.4 2.2 0 1.4 3.3 4.7 4.7 4.7.8 0 1.3-1.4 2.2-1.4.7 0 3.4 1.3 3.4 2 0 1.7-1.7 3.4-3.4 3.4-4.9 0-11-6.1-11-11 0-1.7 1.8-3.3 3.5-3.3Z"/>',
  password:
    '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none"/>',
  url: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-4.4 4.7-4.4 12.3 0 17M12 3.5c4.4 4.7 4.4 12.3 0 17"/>',
  location:
    '<path d="M12 21c-4-3.8-7-7-7-10.6A7 7 0 0 1 19 10.4C19 14 16 17.2 12 21Z"/><circle cx="12" cy="10.3" r="2.3"/>',
  textarea: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M6.5 9h11M6.5 12.5h7"/>',
  editor: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 8.5h18M6.5 12.5h5M6.5 16h9"/>',
  signature:
    '<path d="M3 16.5c2.5-6 4.5-8 5.3-6.8.9 1.3-2.4 7.3-1 7.8 1.3.5 3-3.4 4.2-3.1 1 .2.2 2.4 1.3 2.6 1 .2 1.8-1.3 3.2-1.3"/><path d="M3.5 20h17"/>',
  checkbox: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12.2 2.4 2.6 4.8-5.4"/>',
  checkboxgroup:
    '<rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5"/><path d="m5.4 7.2 1.3 1.4 2.2-2.7"/><rect x="3.5" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="m5.4 16.7 1.3 1.4 2.2-2.7"/><path d="M13.5 7.2h7M13.5 16.7h7"/>',
  checkboxBlocks:
    '<rect x="3.5" y="3.5" width="17" height="7.5" rx="2"/><path d="m6.3 7.2 1.2 1.3 2-2.4"/><rect x="3.5" y="13" width="17" height="7.5" rx="2"/><path d="m6.3 16.7 1.2 1.3 2-2.4"/>',
  checkboxTabs:
    '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M9 8v8M15 8v8"/><path d="m4.9 12 1 1.1 1.7-2"/>',
  radio: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/>',
  radiogroup:
    '<circle cx="6.5" cy="7.2" r="3"/><circle cx="6.5" cy="7.2" r="1.2" fill="currentColor" stroke="none"/><circle cx="6.5" cy="16.8" r="3"/><path d="M13.5 7.2h7M13.5 16.8h7"/>',
  radioBlocks:
    '<rect x="3.5" y="3.5" width="17" height="7.5" rx="2"/><circle cx="7.2" cy="7.2" r="1.6"/><rect x="3.5" y="13" width="17" height="7.5" rx="2"/><circle cx="7.2" cy="16.7" r="1.6"/>',
  radioTabs:
    '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M9 8v8M15 8v8"/><circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  toggle: '<rect x="3" y="7.5" width="18" height="9" rx="4.5"/><circle cx="16" cy="12" r="2.8" fill="currentColor" stroke="none"/>',
  select: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="m14.7 10.8 2 2.2 2-2.2"/>',
  multiselect:
    '<rect x="3" y="7" width="18" height="10" rx="2"/><rect x="5.5" y="9.8" width="5" height="4.4" rx="1"/><path d="m15.2 10.8 1.9 2.1 1.9-2.1"/>',
  tags:
    '<path d="M4 4.8A.8.8 0 0 1 4.8 4h5.9c.2 0 .4.1.6.2l8.5 8.5c.3.3.3.8 0 1.1l-5.9 5.9a.8.8 0 0 1-1.1 0L4.2 11.3a.8.8 0 0 1-.2-.6V4.8Z"/><circle cx="8.2" cy="8.2" r="1.3" fill="currentColor" stroke="none"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  datetime:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="15" cy="15.5" r="3"/><path d="M15 14.2v1.4l1.1.8"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  dates:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="8" cy="14.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12.5" cy="14.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="17" cy="14.5" r="1.2" fill="currentColor" stroke="none"/>',
  dateRange:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7 15.5h10m-3-2.5 3 2.5-3 2.5"/>',
  slider: '<path d="M3 12h18"/><circle cx="10" cy="12" r="3" fill="currentColor" stroke="none"/>',
  rangeSlider:
    '<path d="M3 12h18"/><circle cx="8" cy="12" r="3" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="3" fill="currentColor" stroke="none"/>',
  verticalSlider: '<path d="M12 3v18"/><circle cx="12" cy="9" r="3" fill="currentColor" stroke="none"/>',
  file: '<path d="M6 3h7.5L19 8.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M13.5 3v5.5H19"/>',
  multifile:
    '<path d="M8.5 6.5H15L18.5 10v8.5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z"/><path d="M15 6.5V10h3.5"/><path d="M5.5 16.5v-12a1 1 0 0 1 1-1H13"/>',
  image:
    '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m5 16.5 4-4 3 3 2.5-2.5 4.5 4"/><path d="M15 8.5h4M17 6.5v4"/>',
  multiImage:
    '<rect x="6" y="7.5" width="15" height="12" rx="2"/><path d="m8 17 3.5-3.5 2.5 2.5 2.5-2.5 2.5 2.5"/><path d="M3.5 15v-9a2 2 0 0 1 2-2H17"/>',
  gallery:
    '<rect x="3.5" y="3.5" width="7.3" height="7.3" rx="1.5"/><rect x="13.2" y="3.5" width="7.3" height="7.3" rx="1.5"/><rect x="3.5" y="13.2" width="7.3" height="7.3" rx="1.5"/><rect x="13.2" y="13.2" width="7.3" height="7.3" rx="1.5"/>',
  captcha:
    '<path d="M12 3 5 5.5v5c0 4.5 3 8.2 7 9.5 4-1.3 7-5 7-9.5v-5L12 3Z"/><path d="m8.8 11.8 2.2 2.3 4.2-4.7"/>',
  hidden:
    '<path d="m3.5 4.5 17 15"/><path d="M8.6 6.1A9.7 9.7 0 0 1 12 5.5c4.8 0 8.4 3.6 9.5 6.5-.5 1.3-1.5 2.9-3 4.1M6 7.6C4 9 2.9 10.8 2.5 12c1.1 2.9 4.7 6.5 9.5 6.5 1.3 0 2.5-.3 3.6-.7"/><path d="M9.9 10a3 3 0 0 0 4.2 4.1"/>',
  submit: '<path d="m4 11.5 16.5-7-6.7 16-2.3-6.7L4 11.5Z"/><path d="m11.5 13.8 4.5-4.5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  primaryButton:
    '<rect x="3" y="8" width="18" height="8" rx="2.5" fill="currentColor" stroke="none" opacity="0.25"/><rect x="3" y="8" width="18" height="8" rx="2.5"/><path d="M8 12h8"/>',
  secondaryButton: '<rect x="3" y="8" width="18" height="8" rx="2.5"/><path d="M9 12h6"/>',
  dangerButton:
    '<rect x="3" y="8" width="18" height="8" rx="2.5"/><path d="M12 10.2v2.3"/><circle cx="12" cy="14.3" r="0.9" fill="currentColor" stroke="none"/>',
  p: '<path d="M17 4v16M13 4v16M17 4h-6.5a4.25 4.25 0 0 0 0 8.5H13"/>',
  quote:
    '<path d="M10 7.5c-3 .5-4.5 2.3-4.5 5.2v3.8H10v-5H7.6c.2-1.7 1-2.7 2.4-3.2V7.5Z" fill="currentColor" stroke="none"/><path d="M18.5 7.5c-3 .5-4.5 2.3-4.5 5.2v3.8h4.5v-5h-2.4c.2-1.7 1-2.7 2.4-3.2V7.5Z" fill="currentColor" stroke="none"/>',
  img: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.6"/><path d="m5 17.5 4-4 2.7 2.7 3-3.2 4.3 4.5"/>',
  link:
    '<path d="M10.5 13.5a4 4 0 0 0 6 .4l2.3-2.3a4 4 0 1 0-5.7-5.7l-1.2 1.2"/><path d="M13.5 10.5a4 4 0 0 0-6-.4l-2.3 2.3a4 4 0 1 0 5.7 5.7l1.2-1.2"/>',
  divider: '<path d="M3 12h18"/><path d="M7 6.5h10M7 17.5h10" opacity="0.4"/>',
  spacer:
    '<path d="M4 5.5h16M4 18.5h16" opacity="0.4"/><path d="M12 8.5v7"/><path d="m9 10.5 3-2 3 2M9 13.5l3 2 3-2"/>',
  html: '<path d="m9 8-4.5 4L9 16"/><path d="m15 8 4.5 4L15 16"/><path d="m13.3 4.5-2.6 15"/>',
  container: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><rect x="6" y="8" width="12" height="8" rx="1" opacity="0.55"/>',
  container2: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M12 4.5v15"/>',
  container3: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M9 4.5v15M15 4.5v15"/>',
  container4: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7.5 4.5v15M12 4.5v15M16.5 4.5v15"/>',
  list:
    '<circle cx="5" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="5" cy="18" r="1.2" fill="currentColor" stroke="none"/><path d="M9.5 6h11M9.5 12h11M9.5 18h11"/>',
  nestedList:
    '<circle cx="5" cy="6" r="1.2" fill="currentColor" stroke="none"/><path d="M9 6h11.5"/><circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none"/><path d="M13 12h7.5"/><circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none"/><path d="M13 18h7.5"/>',
  tabs:
    '<path d="M3 8.5V6a1.5 1.5 0 0 1 1.5-1.5H9L10.5 7h9A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5v-9Z"/><path d="M3 9.5h18"/>',
  tab: '<path d="M3 17.5v-9A1.5 1.5 0 0 1 4.5 7H9l1.5 2h9a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5Z"/>',
  steps:
    '<circle cx="4.8" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19.2" cy="12" r="2.2"/><path d="M7 12h2.8M14.2 12h2.8"/>',
  step: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
}

/** 1–3 letter fallbacks for keys best shown as text */
const textGlyphs: Record<string, string> = {
  h1: 'H1',
  h2: 'H2',
  h3: 'H3',
  h4: 'H4',
}

const markup = computed(() => {
  const g = glyphs[props.icon]
  if (g) return g
  const letters = textGlyphs[props.icon] ?? props.icon.slice(0, 3).toUpperCase()
  return `<text x="12" y="16.5" text-anchor="middle" font-size="11" font-weight="700" font-family="inherit" fill="currentColor" stroke="none">${letters}</text>`
})
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="block"
    v-html="markup"
  />
</template>
