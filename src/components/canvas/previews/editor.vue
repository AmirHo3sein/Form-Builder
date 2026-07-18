<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  useFieldPreview,
  rowStyle,
  mutedStyle,
  labelStyle,
  errorStyle,
  fieldWrapperClass,
  fieldLabelClass,
  fieldBodyClass,
  type PreviewProps,
} from './_shared'

const props = defineProps<PreviewProps>()
const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const {
  label,
  info,
  description,
  before,
  between,
  after,
  disabled,
  readonly,
  firstError,
  current,
  labelPosition,
} = useFieldPreview(props)

const bodyRef = ref<HTMLElement | null>(null)

const html = computed(() => (typeof current.value === 'string' ? current.value : ''))
const editable = computed(() => props.live && !disabled.value && !readonly.value)
const rowStyles = computed(() => ({ ...rowStyle(disabled.value), padding: '0' }))

onMounted(() => {
  if (bodyRef.value) bodyRef.value.innerHTML = html.value
})

// Only write back when the value changed externally (avoid caret jumps while typing)
watch(html, (v) => {
  const el = bodyRef.value
  if (el && el.innerHTML !== v && document.activeElement !== el) {
    el.innerHTML = v
  }
})

interface Tool {
  cmd: string
  title: string
  glyph?: string
  glyphClass?: string
}

const tools: Tool[] = [
  { cmd: 'bold', title: 'Bold', glyph: 'B', glyphClass: 'font-bold' },
  { cmd: 'italic', title: 'Italic', glyph: 'I', glyphClass: 'italic font-serif' },
  { cmd: 'underline', title: 'Underline', glyph: 'U', glyphClass: 'underline' },
  { cmd: 'strikeThrough', title: 'Strikethrough', glyph: 'S', glyphClass: 'line-through' },
  { cmd: 'insertUnorderedList', title: 'Bullet list' },
  { cmd: 'createLink', title: 'Insert link' },
]

function exec(cmd: string) {
  if (!editable.value) return
  bodyRef.value?.focus()
  if (cmd === 'createLink') {
    const url = window.prompt('Link URL')
    if (url) document.execCommand('createLink', false, url)
  } else {
    document.execCommand(cmd, false)
  }
  onInput()
}

function onInput() {
  emit('update:value', bodyRef.value?.innerHTML ?? '')
}
</script>

<template>
  <div
    :class="[
      !live && 'pointer-events-none select-none',
      disabled && 'opacity-60',
      fieldWrapperClass(labelPosition),
    ]"
  >
    <label v-if="label" class="flex items-center gap-1.5 font-medium" :class="fieldLabelClass(labelPosition)" :style="labelStyle">
      <span>{{ label }}</span>
      <span
        v-if="info"
        :title="info"
        class="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full text-[9px] font-bold"
        style="background: var(--vf-bg-passive); color: var(--vf-color-muted)"
        >?</span
      >
    </label>

    <div :class="fieldBodyClass(labelPosition)">
      <div v-if="before" :style="mutedStyle">{{ before }}</div>
      <div v-if="between" :style="mutedStyle">{{ between }}</div>

      <div class="vf-row flex flex-col overflow-hidden" :style="rowStyles">
        <div
          class="flex items-center gap-0.5 border-b px-1.5 py-1"
          :style="{ background: 'var(--vf-gray-50)', borderColor: 'var(--vf-border-color-input)' }"
        >
          <button
            v-for="tool in tools"
            :key="tool.cmd"
            type="button"
            class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[13px] hover:bg-black/5"
            :style="{ color: 'var(--vf-color-input)' }"
            :title="tool.title"
            :tabindex="-1"
            @mousedown.prevent
            @click="exec(tool.cmd)"
          >
            <span v-if="tool.glyph" :class="tool.glyphClass">{{ tool.glyph }}</span>
            <svg
              v-else-if="tool.cmd === 'insertUnorderedList'"
              viewBox="0 0 24 24"
              class="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            >
              <line x1="9" y1="6" x2="20" y2="6" />
              <line x1="9" y1="12" x2="20" y2="12" />
              <line x1="9" y1="18" x2="20" y2="18" />
              <circle cx="5" cy="6" r="0.5" fill="currentColor" />
              <circle cx="5" cy="12" r="0.5" fill="currentColor" />
              <circle cx="5" cy="18" r="0.5" fill="currentColor" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              class="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </button>
        </div>
        <div
          ref="bodyRef"
          class="vf-editor-body min-h-24 w-full outline-none"
          :style="{
            padding: 'var(--vf-py-input) var(--vf-px-input)',
            fontSize: 'var(--vf-font-size)',
            lineHeight: 'var(--vf-line-height)',
            color: 'var(--vf-color-input)',
          }"
          :contenteditable="editable"
          :tabindex="live ? undefined : -1"
          @input="onInput"
        />
      </div>

      <div v-if="after" :style="mutedStyle">{{ after }}</div>
      <div v-if="description" :style="mutedStyle">{{ description }}</div>
      <div v-if="firstError" :style="errorStyle">{{ firstError }}</div>
    </div>
  </div>
</template>

<style scoped>
.vf-row:focus-within {
  box-shadow: 0 0 0 var(--vf-ring-width) var(--vf-ring-color);
  border-color: var(--vf-primary) !important;
}
.vf-editor-body :deep(ul) {
  list-style: disc;
  padding-left: 1.25rem;
}
.vf-editor-body :deep(ol) {
  list-style: decimal;
  padding-left: 1.25rem;
}
.vf-editor-body :deep(a) {
  color: var(--vf-primary);
  text-decoration: underline;
}
</style>
