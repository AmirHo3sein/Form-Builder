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

const addTileStyle = computed(() => ({
  borderStyle: 'dashed',
  borderWidth: '2px',
  borderColor: dragOver.value ? 'var(--vf-primary)' : 'var(--vf-border-color-input)',
  borderRadius: 'var(--vf-radius-input)',
  background: dragOver.value ? 'var(--vf-bg-selected)' : 'var(--vf-bg-input)',
}))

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

      <div class="grid grid-cols-4 gap-2">
        <!-- Thumbnails (live) -->
        <div
          v-for="(f, i) in files"
          :key="`${f.name}-${i}`"
          class="group relative aspect-square overflow-hidden"
          :style="{ borderRadius: 'var(--vf-radius-input)', background: 'var(--vf-bg-passive)' }"
        >
          <img :src="thumbUrl(f)" :alt="f.name" class="h-full w-full object-cover" />
          <button
            v-if="live"
            type="button"
            class="absolute top-1 right-1 cursor-pointer rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
            :aria-label="`Remove ${f.name}`"
            @click="removeAt(i)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="h-3 w-3"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>

        <!-- Add tile -->
        <div
          class="flex aspect-square flex-col items-center justify-center gap-1 text-center transition-colors"
          :class="live && !disabled ? 'cursor-pointer' : ''"
          :style="addTileStyle"
          role="button"
          :aria-label="'Add images'"
          :tabindex="live && !disabled ? 0 : -1"
          @click="openPicker()"
          @keydown.enter="openPicker()"
          @dragover.prevent="live && !disabled ? (dragOver = true) : undefined"
          @dragleave="dragOver = false"
          @drop.prevent="onDrop"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="h-5 w-5" style="color: var(--vf-color-muted)"><path d="M12 5v14M5 12h14" /></svg>
          <span class="text-[11px] leading-tight" style="color: var(--vf-color-placeholder)">Add images</span>
        </div>
      </div>

      <div v-if="str('description')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('description') }}</div>
      <div v-if="errors && errors.length" class="text-[13px]" style="color: var(--vf-danger)">{{ errors[0] }}</div>
      <div v-if="str('after')" class="text-[13px]" style="color: var(--vf-color-muted)">{{ str('after') }}</div>
    </div>
  </div>
</template>
