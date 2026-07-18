<script setup lang="ts">
import { computed, ref, defineAsyncComponent } from 'vue'
import type { BuilderElement } from '@/types'

const FormRenderer = defineAsyncComponent(() => import('../FormRenderer.vue'))

const props = defineProps<{
  element: BuilderElement
  live: boolean
  value?: unknown
  errors?: string[]
  data?: Record<string, unknown>
  allErrors?: Record<string, string[]>
}>()

const emit = defineEmits<{
  (e: 'update:value', value: unknown): void
  (e: 'update', name: string, value: unknown): void
}>()

const steps = computed(() =>
  (props.element.children ?? []).filter((c) => c.type === 'step'),
)

const current = ref(0)
const currentIndex = computed(() =>
  Math.min(Math.max(current.value, 0), Math.max(steps.value.length - 1, 0)),
)
const currentStep = computed<BuilderElement | undefined>(
  () => steps.value[currentIndex.value],
)
const isLast = computed(() => currentIndex.value >= steps.value.length - 1)

function stepLabel(step: BuilderElement): string {
  return String(step.schema.label ?? '') || step.name
}

function stepButtons(step: BuilderElement): { previous?: string; next?: string } {
  const b = step.schema.buttons
  return b && typeof b === 'object' ? (b as { previous?: string; next?: string }) : {}
}

function goTo(i: number) {
  // Header navigation is an editor affordance; live navigates via buttons.
  if (!props.live) current.value = i
}

function previous() {
  if (currentIndex.value > 0) current.value = currentIndex.value - 1
}

function next() {
  if (!isLast.value) current.value = currentIndex.value + 1
}

function finish() {
  emit('update:value', '__submit__')
}

function circleStyle(i: number): Record<string, string> {
  if (i < currentIndex.value) {
    return {
      background: 'var(--vf-primary)',
      color: 'var(--vf-color-on-primary)',
      border: '2px solid var(--vf-primary)',
    }
  }
  if (i === currentIndex.value) {
    return {
      background: 'transparent',
      color: 'var(--vf-primary)',
      border: '2px solid var(--vf-primary)',
      boxShadow: '0 0 0 var(--vf-ring-width, 2px) var(--vf-ring-color)',
    }
  }
  return {
    background: 'var(--vf-gray-100)',
    color: 'var(--vf-gray-400)',
    border: '2px solid var(--vf-gray-300)',
  }
}

function onChildUpdate(name: string, value: unknown) {
  emit('update', name, value)
}
</script>

<template>
  <div>
    <div
      v-if="steps.length === 0"
      class="rounded-md border border-dashed px-3 py-6 text-center text-[13px]"
      :style="{ borderColor: 'var(--vf-gray-300)', color: 'var(--vf-color-muted)' }"
    >
      No steps yet
    </div>

    <template v-else>
      <!-- Step header -->
      <div class="mb-5 flex items-center">
        <template v-for="(step, i) in steps" :key="step.id">
          <div
            v-if="i > 0"
            class="mx-2 h-px min-w-4 flex-1"
            :style="{
              background:
                i <= currentIndex ? 'var(--vf-primary)' : 'var(--vf-gray-300)',
            }"
          />
          <button
            type="button"
            class="flex shrink-0 items-center gap-2"
            :class="live ? 'cursor-default' : 'cursor-pointer'"
            :tabindex="live ? -1 : undefined"
            @click.stop="goTo(i)"
          >
            <span
              class="flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-semibold"
              :style="circleStyle(i)"
            >{{ i + 1 }}</span>
            <span
              class="text-[13px] font-medium"
              :style="{
                color:
                  i === currentIndex
                    ? 'var(--vf-primary)'
                    : i < currentIndex
                      ? 'var(--vf-color-input)'
                      : 'var(--vf-color-muted)',
              }"
            >{{ stepLabel(step) }}</span>
          </button>
        </template>
      </div>

      <!-- Current step content -->
      <template v-if="currentStep">
        <div
          v-if="(currentStep.children ?? []).length === 0 && !live"
          class="rounded-md border border-dashed px-3 py-6 text-center text-[13px]"
          :style="{ borderColor: 'var(--vf-gray-300)', color: 'var(--vf-color-muted)' }"
        >
          Drop elements here
        </div>
        <FormRenderer
          v-else
          :key="currentStep.id"
          :elements="currentStep.children ?? []"
          :live="live"
          :data="data ?? {}"
          :errors="allErrors ?? {}"
          @update="onChildUpdate"
        />

        <!-- Live navigation -->
        <div v-if="live" class="mt-5 flex items-center justify-between">
          <button
            v-if="currentIndex > 0"
            type="button"
            class="text-[14px] font-medium"
            :style="{
              background: 'var(--vf-gray-200)',
              color: 'var(--vf-color-input)',
              borderRadius: 'var(--vf-radius-btn)',
              padding: 'var(--vf-py-btn) var(--vf-px-btn)',
            }"
            @click="previous"
          >{{ stepButtons(currentStep).previous || 'Previous' }}</button>
          <span v-else />

          <button
            v-if="!isLast"
            type="button"
            class="text-[14px] font-medium"
            :style="{
              background: 'var(--vf-primary)',
              color: 'var(--vf-color-on-primary)',
              borderRadius: 'var(--vf-radius-btn)',
              padding: 'var(--vf-py-btn) var(--vf-px-btn)',
            }"
            @click="next"
          >{{ stepButtons(currentStep).next || 'Next' }}</button>
          <button
            v-else
            type="button"
            class="text-[14px] font-medium"
            :style="{
              background: 'var(--vf-primary)',
              color: 'var(--vf-color-on-primary)',
              borderRadius: 'var(--vf-radius-btn)',
              padding: 'var(--vf-py-btn) var(--vf-px-btn)',
            }"
            @click="finish"
          >{{ stepButtons(currentStep).next || 'Finish' }}</button>
        </div>
      </template>
    </template>
  </div>
</template>
