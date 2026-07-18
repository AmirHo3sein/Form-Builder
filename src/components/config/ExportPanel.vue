<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBuilderStore } from '@/stores/builder'
import { generateJson, generateVueCode, kebabCase } from '@/logic/export'
import type { BuilderObject } from '@/types'

const builder = useBuilderStore()

type OutputFormat = 'vue' | 'json'
const format = ref<OutputFormat>('vue')

const formats: { key: OutputFormat; label: string }[] = [
  { key: 'vue', label: 'Vue component' },
  { key: 'json', label: 'JSON' },
]

const builderObject = computed<BuilderObject>(() => ({
  settings: builder.settings,
  tree: builder.tree,
  theme: builder.theme,
}))

const code = computed(() =>
  format.value === 'vue'
    ? generateVueCode(builderObject.value)
    : generateJson(builderObject.value),
)

const baseName = computed(() => kebabCase(builder.settings.name))

/* ------------------------------ actions ---------------------------- */

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    copied.value = true
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = false), 1500)
  } catch {
    alert('Could not copy to clipboard.')
  }
}

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function download() {
  if (format.value === 'vue') {
    downloadFile(`${baseName.value}.vue`, code.value, 'text/plain')
  } else {
    downloadFile(`${baseName.value}.json`, code.value, 'application/json')
  }
}

function downloadBuilderJson() {
  const pretty = JSON.stringify(JSON.parse(builder.snapshot()), null, 2)
  downloadFile(`${baseName.value}.builder.json`, pretty, 'application/json')
}

/* ------------------------------ import ----------------------------- */

const fileInput = ref<HTMLInputElement | null>(null)

async function onImportFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const parsed: unknown = JSON.parse(await file.text())
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray((parsed as { tree?: unknown }).tree)
    ) {
      throw new Error('Not a builder object')
    }
    builder.loadBuilderObject(parsed as BuilderObject)
  } catch {
    alert('Invalid builder JSON file.')
  }
}
</script>

<template>
  <div class="p-3 space-y-3 text-[13px]">
    <!-- Output format toggle -->
    <div class="flex items-center gap-2">
      <span class="text-[12px] text-chrome-300">Output</span>
      <div class="inline-flex rounded bg-chrome-900 border border-chrome-700 p-0.5">
        <button
          v-for="f in formats"
          :key="f.key"
          class="px-2.5 py-1 text-[12px] rounded transition-colors"
          :class="
            format === f.key
              ? 'bg-chrome-600 text-white'
              : 'text-chrome-400 hover:text-chrome-200'
          "
          @click="format = f.key"
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <!-- Code preview -->
    <pre
      class="bg-chrome-950 rounded p-3 text-[12px] leading-[1.6] text-chrome-200 overflow-auto max-h-[50vh] panel-scroll font-mono whitespace-pre"
    >{{ code }}</pre>

    <!-- Actions -->
    <div class="flex flex-wrap items-center gap-2">
      <button
        class="px-3 py-1.5 text-[12px] font-medium rounded bg-accent-600 hover:bg-accent-700 text-white transition-colors"
        @click="copy"
      >
        {{ copied ? 'Copied!' : 'Copy' }}
      </button>
      <button
        class="px-3 py-1.5 text-[12px] font-medium rounded bg-chrome-700 hover:bg-chrome-600 text-chrome-200 transition-colors"
        @click="download"
      >
        Download {{ format === 'vue' ? '.vue' : '.json' }}
      </button>
      <div class="w-px h-5 bg-chrome-700 mx-1"></div>
      <button
        class="px-3 py-1.5 text-[12px] font-medium rounded bg-chrome-700 hover:bg-chrome-600 text-chrome-200 transition-colors"
        title="Download the editable builder state as JSON"
        @click="downloadBuilderJson"
      >
        Download builder JSON
      </button>
      <button
        class="px-3 py-1.5 text-[12px] font-medium rounded bg-chrome-700 hover:bg-chrome-600 text-chrome-200 transition-colors"
        title="Load a previously downloaded builder JSON"
        @click="fileInput?.click()"
      >
        Import JSON
      </button>
      <input
        ref="fileInput"
        type="file"
        accept="application/json,.json"
        class="hidden"
        @change="onImportFile"
      />
    </div>
  </div>
</template>
