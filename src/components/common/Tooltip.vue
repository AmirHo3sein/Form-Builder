<script setup lang="ts">
/**
 * Lightweight hover tooltip, replacing the native `title` attribute
 * (which shows only after the browser/OS's own ~700-1500ms delay, can't be
 * styled, and — unlike this component — gets clipped whenever the trigger
 * sits inside a scrollable container, since CSS `overflow` clips
 * absolutely-positioned descendants regardless of z-index).
 *
 * Teleported to <body> and positioned from the trigger's real
 * getBoundingClientRect(), then clamped to stay within the viewport —
 * correct even for triggers near the edge of a scrolling side panel.
 *
 * Usage: wrap the trigger element in the default slot.
 *   <Tooltip text="Shown below the field.">
 *     <IconButton />
 *   </Tooltip>
 */
import { nextTick, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    text?: string
    /** Which side of the trigger the tooltip appears on */
    position?: 'top' | 'bottom'
  }>(),
  { position: 'top' },
)

const VIEWPORT_MARGIN = 8
const TRIGGER_GAP = 6

const triggerEl = ref<HTMLElement | null>(null)
const tooltipEl = ref<HTMLElement | null>(null)
const visible = ref(false)
const top = ref(0)
const left = ref(0)
const arrowLeft = ref(0)

async function reposition() {
  if (!triggerEl.value) return
  await nextTick()
  const trigger = triggerEl.value.getBoundingClientRect()
  const tw = tooltipEl.value?.offsetWidth ?? 0
  const th = tooltipEl.value?.offsetHeight ?? 0
  const centerX = trigger.left + trigger.width / 2

  let l = centerX - tw / 2
  l = Math.max(VIEWPORT_MARGIN, Math.min(l, window.innerWidth - tw - VIEWPORT_MARGIN))
  top.value = props.position === 'bottom' ? trigger.bottom + TRIGGER_GAP : trigger.top - TRIGGER_GAP - th
  left.value = l
  // Keep the arrow pointing at the trigger even after the box was clamped.
  arrowLeft.value = Math.max(10, Math.min(centerX - l, tw - 10))
}

function show() {
  visible.value = true
  void reposition()
}

function hide() {
  visible.value = false
}
</script>

<template>
  <span ref="triggerEl" class="inline-flex" @mouseenter="show" @mouseleave="hide" @focusin="show" @focusout="hide">
    <slot />
  </span>
  <Teleport to="body">
    <div
      v-if="visible && text"
      ref="tooltipEl"
      role="tooltip"
      class="pointer-events-none fixed z-[100] w-max max-w-[240px] rounded bg-chrome-950 px-2 py-1 text-[11px] leading-snug whitespace-pre-line text-chrome-100 shadow-lg ring-1 ring-black/10"
      :style="{ top: `${top}px`, left: `${left}px` }"
    >
      {{ text }}
      <span
        class="absolute h-1.5 w-1.5 rotate-45 bg-chrome-950"
        :style="{ left: `${arrowLeft}px` }"
        :class="position === 'bottom' ? '-top-[3px] -translate-x-1/2' : '-bottom-[3px] -translate-x-1/2'"
      />
    </div>
  </Teleport>
</template>
