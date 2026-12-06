<script setup lang="ts">
// A drawn battery: body, terminal cap, fill to the charge level, and a bolt
// while charging. Fill turns warm under 20% and red under 10% on battery.
const props = withDefaults(defineProps<{
  level: number
  charging?: boolean
  width?: number
}>(), {
  charging: false,
  width: 22,
})

const h = computed(() => Math.round(props.width * 0.48))
const cap = computed(() => Math.max(2, Math.round(props.width * 0.07)))
const body = computed(() => props.width - cap.value - 1)
const r = computed(() => Math.max(2, h.value * 0.28))
const inset = computed(() => Math.max(1.5, props.width * 0.06))
const fillW = computed(() => Math.max(0, Math.min(1, props.level / 100)) * (body.value - inset.value * 2))
const tone = computed(() => {
  if (props.charging)
    return 'var(--battery)'
  if (props.level < 10)
    return 'var(--danger)'
  if (props.level < 20)
    return 'var(--warn)'
  return 'var(--battery)'
})
</script>

<template>
  <svg
    :width="width"
    :height="h"
    :viewBox="`0 0 ${width} ${h}`"
    aria-hidden="true"
  >
    <rect
      x="0.5"
      y="0.5"
      :width="body - 1"
      :height="h - 1"
      :rx="r"
      fill="none"
      stroke="var(--ink-4)"
    />
    <rect
      :x="body + 0.5"
      :y="h * 0.32"
      :width="cap"
      :height="h * 0.36"
      :rx="cap / 2"
      fill="var(--ink-4)"
    />
    <rect
      :x="inset"
      :y="inset"
      :width="fillW"
      :height="h - inset * 2"
      :rx="Math.max(1, r - inset * 0.6)"
      :fill="tone"
      class="transition-[width] duration-500 ease-orbit"
    />
    <path
      v-if="charging && width >= 40"
      :transform="`translate(${body / 2 - h * 0.22} ${h * 0.14}) scale(${h / 32})`"
      d="M11 0 L1 15 H8 L6 26 L17 10 H10 Z"
      fill="var(--ink)"
      stroke="var(--on-accent)"
      stroke-width="1.5"
      stroke-linejoin="round"
    />
  </svg>
</template>
