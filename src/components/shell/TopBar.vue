<script setup lang="ts">
import { ref } from 'vue'
import { useBuilderStore } from '@/stores/builder'
import { templates } from '@/logic/templates'

const builder = useBuilderStore()
const templatesOpen = ref(false)

function loadTemplate(index: number) {
  const template = templates[index]
  templatesOpen.value = false
  if (!template) return
  if (
    builder.isEmpty ||
    window.confirm(
      `Load "${template.label}"? This will replace your current form.`,
    )
  ) {
    builder.loadBuilderObject(template.builderObject)
  }
}

function resetForm() {
  if (builder.isEmpty) return
  if (window.confirm('Reset the form? All elements will be removed.')) {
    builder.clearForm()
  }
}
</script>

<template>
  <header
    class="flex h-12 shrink-0 items-center gap-3 border-b border-chrome-700 bg-chrome-950 px-3"
  >
    <!-- Brand -->
    <div class="flex select-none items-center gap-2">
      <span
        class="flex h-7 w-7 items-center justify-center rounded-md bg-accent-600"
      >
        <svg
          viewBox="0 0 24 24"
          class="h-4.5 w-4.5 text-white"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m5 12.5 4.5 5L19 6.5" />
        </svg>
      </span>
      <span class="flex items-baseline gap-1.5">
        <span class="text-[15px] font-bold tracking-tight text-white"
          >Formable</span
        >
        <span
          class="text-[9px] font-semibold tracking-[0.18em] text-chrome-400"
          >BUILDER</span
        >
      </span>
    </div>

    <!-- Load template dropdown -->
    <div class="relative">
      <button
        type="button"
        class="flex h-8 items-center gap-1.5 rounded bg-accent-600 px-3 text-[13px] font-medium text-white transition-colors hover:bg-accent-700"
        @click="templatesOpen = !templatesOpen"
      >
        Load template
        <svg
          viewBox="0 0 24 24"
          class="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9.5 6 6 6-6" />
        </svg>
      </button>

      <template v-if="templatesOpen">
        <div class="fixed inset-0 z-40" @click="templatesOpen = false" />
        <div
          class="absolute left-0 top-full z-50 mt-1.5 w-56 overflow-hidden rounded-md border border-chrome-700 bg-chrome-800 py-1 shadow-xl shadow-black/40"
        >
          <button
            v-for="(template, i) in templates"
            :key="template.label"
            type="button"
            class="block w-full px-3 py-2 text-left text-[13px] text-chrome-200 transition-colors hover:bg-chrome-700 hover:text-white"
            @click="loadTemplate(i)"
          >
            {{ template.label }}
          </button>
          <div
            v-if="templates.length === 0"
            class="px-3 py-2 text-[13px] text-chrome-400"
          >
            No templates available
          </div>
        </div>
      </template>
    </div>

    <div class="flex-1" />

    <!-- Reset -->
    <button
      type="button"
      class="flex h-8 items-center gap-1.5 rounded border border-chrome-700 px-3 text-[13px] font-medium text-chrome-300 transition-colors hover:border-chrome-600 hover:text-white"
      @click="resetForm"
    >
      <svg
        viewBox="0 0 24 24"
        class="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
      </svg>
      Reset
    </button>

    <!-- GitHub -->
    <a
      href="#"
      title="GitHub"
      class="flex h-8 w-8 items-center justify-center rounded text-chrome-300 transition-colors hover:bg-chrome-800 hover:text-white"
    >
      <svg
        viewBox="0 0 24 24"
        class="h-5 w-5"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.75 2.69 1.25 3.34.95.1-.74.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.66.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.2.66.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
        />
      </svg>
    </a>
  </header>
</template>
