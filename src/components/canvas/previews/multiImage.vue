<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { BuilderElement } from '@/types'
import { useBuilderStore } from '@/stores/builder'
import { schemaStr } from './_date'
import { fieldWrapperClass, fieldLabelClass, fieldBodyClass } from './_shared'

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
}>()

const emit = defineEmits<{ (e: 'update:value', value: unknown): void }>()

const builder = useBuilderStore()
const s = computed(() => props.element.schema)
const str = (k: string) => schemaStr(s.value, k)

const labelText = computed(
  () => str('label') || (builder.settings.forceLabels === 'on' ? props.element.name : ''),
)
const disabled = computed(() => s.value.disabled === true)
const accept = computed(() => str('accept') || 'image/*')
const labelPosition = computed<'top' | 'left'>(() => (s.value.labelPosition === 'left' ? 'left' : 'top'))

const files = computed<File[]>(() =>
  Array.isArray(props.value) ? props.value.filter((f): f is File => f instanceof File) : [],
)
const dragOver = ref(false)
const inputEl = ref<HTMLInputElement | null>(null)

/* Object-URL cache for thumbnails, revoked on teardown */
const urlCache = new Map<File, string>()
function thumbUrl(f: File): string {
  let u = urlCache.get(f)
  if (!u) {
    u = URL.createObjectURL(f)
    urlCache.set(f, u)
  }
  return u
}
onBeforeUnmount(() => {
  urlCache.forEach((u) => URL.revokeObjectURL(u))
  urlCache.clear()
})

const zoneStyle = computed(() => ({
  borderStyle: 'dashed',
  borderWidth: '2px',
  borderColor: dragOver.value ? 'var(--vf-primary)' : 'var(--vf-border-color-input)',
  borderRadius: 'var(--vf-radius-input)',
  background: dragOver.value ? 'var(--vf-bg-selected)' : 'var(--vf-bg-input)',
}))

const rowStyle = {
  borderStyle: 'solid',
  borderWidth: 'var(--vf-border-width-input)',
  borderColor: 'var(--vf-border-color-input)',
  borderRadius: 'var(--vf-radius-input)',
  background: 'var(--vf-bg-input)',
}

function formatSize(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

function openPicker() {
  if (props.live && !disabled.value) inputEl.value?.click()
}

function append(list: FileList | null | undefined) {
  if (!list || !list.length) return
  emit('update:value', [...files.value, ...Array.from(list)])
}

function onChange(e: Event) {
  const input = e.target as HTMLInputElement
  append(input.files)
  input.value = ''
}

function onDrop(e: DragEvent) {
  dragOver.value = false
  if (!props.live || disabled.value) return
  append(e.dataTransfer?.files)
}

function removeAt(index: number) {
  emit('update:value', files.value.filter((_, i) => i !== index))
}
</script>

<template>
  <div :class="[disabled ? 'opacity-70' : '', fieldWrapperClass(labelPosition)]">
    <div v-if="str('before')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('before') }}</div>

    <label v-if="labelText" class="flex items-center gap-1 text-[14px] font-medium" :class="fieldLabelClass(labelPosition)" style="color: var(--vf-color-input)">
      {{ labelText }}
      <span v-if="str('info')" :title="str('info')" class="inline-flex cursor-help" style="color: var(--vf-color-muted)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-3.5 w-3.5"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
      </span>
    </label>

    <div :class="fieldBodyClass(labelPosition)">
      <div v-if="str('between')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('between') }}</div>

      <input
        v-if="live"
        ref="inputEl"
        type="file"
        class="hidden"
        multiple
        :accept="accept"
        :disabled="disabled"
        @change="onChange"
      />

      <div
        class="flex flex-col items-center justify-center gap-1 px-4 py-6 text-center transition-colors"
        :class="live && !disabled ? 'cursor-pointer' : ''"
        :style="zoneStyle"
        @click="openPicker()"
        @dragover.prevent="live && !disabled ? (dragOver = true) : undefined"
        @dragleave="dragOver = false"
        @drop.prevent="onDrop"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6" style="color: var(--vf-color-muted)"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></svg>
        <div class="text-[13px]" style="color: var(--vf-color-muted)">
          <span class="font-medium" style="color: var(--vf-primary)">Click to upload</span> or drag and drop
        </div>
        <div class="text-xs" style="color: var(--vf-color-placeholder)">{{ accept }}</div>
      </div>

      <div v-if="live && files.length" class="space-y-1.5">
        <div
          v-for="(f, i) in files"
          :key="`${f.name}-${i}`"
          class="flex items-center gap-2.5 p-2"
          :style="rowStyle"
        >
          <img
            :src="thumbUrl(f)"
            :alt="f.name"
            class="h-10 w-10 shrink-0 rounded object-cover"
            style="background: var(--vf-bg-passive)"
          />
          <span class="min-w-0 flex-1 truncate text-[13px]" style="color: var(--vf-color-input)">{{ f.name }}</span>
          <span class="shrink-0 text-xs" style="color: var(--vf-color-muted)">{{ formatSize(f.size) }}</span>
          <button
            type="button"
            class="shrink-0 cursor-pointer rounded p-0.5 transition hover:opacity-70"
            style="color: var(--vf-color-muted)"
            :aria-label="`Remove ${f.name}`"
            @click="removeAt(i)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-4 w-4"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
      </div>

      <div v-if="str('description')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('description') }}</div>
      <div v-if="errors && errors.length" class="text-[13px]" style="color: var(--vf-danger)">{{ errors[0] }}</div>
      <div v-if="str('after')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
    </div>
  </div>
</template>
