<script setup lang="ts">
// The signature view: a Sankey of where power comes from and where it goes.
// Ribbon thickness is proportional to watts; when animations are on, dots
// drift along each ribbon at a speed that grows with its wattage.
import type { FlowKey, FlowModel, FlowNode } from '@/lib/flow'
import { watts } from '@/lib/flow'
import { useI18n } from 'vue-i18n'

const props = withDefaults(defineProps<{
  model: FlowModel
  animate?: boolean
  compact?: boolean
}>(), {
  animate: true,
  compact: false,
})

const { t } = useI18n()
const el = useTemplateRef<HTMLDivElement>('el')
const { width, height } = useElementSize(el)
const uid = `f${Math.random().toString(36).slice(2, 8)}`

const NODE_W = 10
const GAP = 12
const MIN_H = 2
const PAD_TOP = 26
const PAD_BOTTOM = 4
const LABEL_H = 22

const labelLeft = computed(() => (props.compact ? 96 : 124))
const labelRight = computed(() => (props.compact ? 116 : 152))

interface PlacedNode extends FlowNode {
  x: number
  y: number
  h: number
  /** where its ribbon meets the hub */
  hubY: number
  hubH: number
  labelY: number
}

function relax(nodes: PlacedNode[], lo: number, hi: number) {
  // Each label wants to sit level with its node. Push them apart top-down so
  // none overlap, then pull back up from the bottom edge if that overflowed.
  if (!nodes.length)
    return
  const min = lo + LABEL_H / 2 - 10
  const max = hi - LABEL_H / 2
  const ys = nodes.map(n => n.y + n.h / 2)
  ys[0] = Math.max(ys[0], min)
  for (let i = 1; i < ys.length; i++)
    ys[i] = Math.max(ys[i], ys[i - 1] + LABEL_H)
  const last = ys.length - 1
  if (ys[last] > max) {
    ys[last] = max
    for (let i = last - 1; i >= 0; i--)
      ys[i] = Math.min(ys[i], ys[i + 1] - LABEL_H)
  }
  ys.forEach((y, i) => {
    nodes[i].labelY = y
  })
}

const layout = computed(() => {
  const W = width.value
  const H = height.value
  const { sources, sinks, total } = props.model
  if (W <= 0 || H <= 0 || total <= 0)
    return null

  const inner = H - PAD_TOP - PAD_BOTTOM
  const most = Math.max(sources.length, sinks.length, 1)
  const k = Math.max(0, inner - GAP * (most - 1)) / total

  const xSrc = labelLeft.value
  const xSink = W - labelRight.value - NODE_W
  // The hub sits left of centre: the split on the way out is the interesting part.
  const xHub = Math.round(xSrc + (xSink - xSrc) * 0.36)
  const hubH = total * k
  const hubY = PAD_TOP + (inner - hubH) / 2

  const place = (nodes: FlowNode[], x: number): PlacedNode[] => {
    const hs = nodes.map(n => Math.max(MIN_H, n.value * k))
    const column = hs.reduce((a, b) => a + b, 0) + GAP * (nodes.length - 1)
    let y = PAD_TOP + (inner - column) / 2
    let hy = hubY
    return nodes.map((n, i) => {
      const placed = { ...n, x, y, h: hs[i], hubY: hy, hubH: n.value * k, labelY: 0 }
      y += hs[i] + GAP
      hy += n.value * k
      return placed
    })
  }

  const src = place(sources, xSrc)
  const snk = place(sinks, xSink)
  relax(src, PAD_TOP, H)
  relax(snk, PAD_TOP, H)

  return { W, H, xSrc, xSink, xHub, hubY, hubH, src, snk }
})

function ribbon(x0: number, y0: number, h0: number, x1: number, y1: number, h1: number) {
  const xm = (x0 + x1) / 2
  return `M${x0},${y0}C${xm},${y0} ${xm},${y1} ${x1},${y1}`
    + `L${x1},${y1 + h1}C${xm},${y1 + h1} ${xm},${y0 + h0} ${x0},${y0 + h0}Z`
}

function spine(x0: number, y0: number, x1: number, y1: number) {
  const xm = (x0 + x1) / 2
  return `M${x0},${y0}C${xm},${y0} ${xm},${y1} ${x1},${y1}`
}

// Faster dots for bigger flows, so a 60 W charge visibly rushes past a 3 W screen.
function speed(v: number) {
  return `${(48 / (12 + 11 * Math.sqrt(v))).toFixed(2)}s`
}

const hovered = ref<FlowKey | null>(null)
const dim = (key: FlowKey) => hovered.value !== null && hovered.value !== key

const names = computed<Record<FlowKey, string>>(() => ({
  adapter: t('node.adapter'),
  batteryOut: t('node.battery'),
  screen: t('node.screen'),
  soc: t('node.soc'),
  fans: t('node.fans'),
  other: t('node.other'),
  device: t('node.device'),
  batteryIn: t('node.battery_in'),
  loss: t('node.loss'),
}))

const summary = computed(() => {
  const part = (n: FlowNode) => `${names.value[n.key]} ${watts(n.value)} W`
  return `${props.model.sources.map(part).join(', ')} in; ${props.model.sinks.map(part).join(', ')} out`
})
</script>

<template>
  <div ref="el" class="relative h-full w-full" @mouseleave="hovered = null">
    <template v-if="layout">
      <svg
        class="absolute inset-0 overflow-visible"
        :width="layout.W"
        :height="layout.H"
        role="img"
        :aria-label="summary"
      >
        <defs>
          <linearGradient
            v-for="n in layout.src"
            :id="`${uid}-${n.key}`"
            :key="n.key"
            gradientUnits="userSpaceOnUse"
            :x1="n.x"
            :x2="layout.xHub"
            y1="0"
            y2="0"
          >
            <stop offset="0" :stop-color="`var(--${n.color})`" stop-opacity="0.7" />
            <stop offset="1" :stop-color="`var(--${n.color})`" stop-opacity="0.3" />
          </linearGradient>
          <linearGradient
            v-for="n in layout.snk"
            :id="`${uid}-${n.key}`"
            :key="n.key"
            gradientUnits="userSpaceOnUse"
            :x1="layout.xHub + NODE_W"
            :x2="n.x"
            y1="0"
            y2="0"
          >
            <stop offset="0" :stop-color="`var(--${n.color})`" stop-opacity="0.3" />
            <stop offset="1" :stop-color="`var(--${n.color})`" stop-opacity="0.7" />
          </linearGradient>
        </defs>

        <!-- Ribbons into the hub -->
        <g
          v-for="n in layout.src"
          :key="n.key"
          class="transition-opacity duration-200"
          :opacity="dim(n.key) ? 0.18 : 1"
          @mouseenter="hovered = n.key"
        >
          <path
            :d="ribbon(n.x + NODE_W, n.y, n.h, layout.xHub, n.hubY, n.hubH)"
            :fill="`url(#${uid}-${n.key})`"
          />
          <path
            v-if="animate"
            :d="spine(n.x + NODE_W, n.y + n.h / 2, layout.xHub, n.hubY + n.hubH / 2)"
            class="flow-dots"
            :stroke-width="Math.min(3, Math.max(1.5, n.h * 0.3))"
            :style="{ animationDuration: speed(n.value) }"
          />
          <rect
            :x="n.x"
            :y="n.y"
            :width="NODE_W"
            :height="n.h"
            rx="3"
            :fill="`var(--${n.color})`"
          />
        </g>

        <!-- Ribbons out of the hub -->
        <g
          v-for="n in layout.snk"
          :key="n.key"
          class="transition-opacity duration-200"
          :opacity="dim(n.key) ? 0.18 : 1"
          @mouseenter="hovered = n.key"
        >
          <path
            :d="ribbon(layout.xHub + NODE_W, n.hubY, n.hubH, n.x, n.y, n.h)"
            :fill="`url(#${uid}-${n.key})`"
          />
          <path
            v-if="animate"
            :d="spine(layout.xHub + NODE_W, n.hubY + n.hubH / 2, n.x, n.y + n.h / 2)"
            class="flow-dots"
            :stroke-width="Math.min(3, Math.max(1.5, n.h * 0.3))"
            :style="{ animationDuration: speed(n.value) }"
          />
          <rect
            :x="n.x"
            :y="n.y"
            :width="NODE_W"
            :height="n.h"
            rx="3"
            :fill="`var(--${n.color})`"
          />
        </g>

        <!-- The system itself -->
        <rect
          :x="layout.xHub"
          :y="layout.hubY"
          :width="NODE_W"
          :height="Math.max(MIN_H, layout.hubH)"
          rx="3"
          fill="var(--ink)"
          opacity="0.88"
        />
      </svg>

      <span
        class="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-xs text-ink-3"
        :style="{ left: `${layout.xHub + NODE_W / 2}px`, top: `${layout.hubY - 22}px` }"
      >{{ $t('node.system') }}</span>

      <div
        v-for="n in layout.src"
        :key="n.key"
        class="absolute flex -translate-y-1/2 items-baseline gap-2 whitespace-nowrap transition-opacity duration-200"
        :class="{ 'opacity-30': dim(n.key) }"
        :style="{ right: `${layout.W - n.x + 10}px`, top: `${n.labelY}px` }"
        @mouseenter="hovered = n.key"
      >
        <span class="text-xs text-ink-2">{{ names[n.key] }}</span>
        <span class="figure" :class="compact ? 'text-[13px]' : 'text-[14px]'">{{ n.estimate ? "≈" : "" }}{{ watts(n.value) }}<span class="unit"> W</span></span>
      </div>

      <div
        v-for="n in layout.snk"
        :key="n.key"
        class="absolute flex -translate-y-1/2 items-baseline gap-2 whitespace-nowrap transition-opacity duration-200"
        :class="{ 'opacity-30': dim(n.key) }"
        :style="{ left: `${n.x + NODE_W + 10}px`, top: `${n.labelY}px` }"
        @mouseenter="hovered = n.key"
      >
        <span class="text-xs text-ink-2">{{ names[n.key] }}</span>
        <span class="figure" :class="compact ? 'text-[13px]' : 'text-[14px]'">{{ n.estimate ? "≈" : "" }}{{ watts(n.value) }}<span class="unit"> W</span></span>
      </div>
    </template>
    <p v-else-if="width > 0 && model.total <= 0" class="grid h-full place-items-center text-ink-3">
      {{ $t('flow.idle') }}
    </p>
  </div>
</template>

<style scoped>
.flow-dots {
  fill: none;
  stroke: var(--ink);
  stroke-opacity: 0.55;
  stroke-linecap: round;
  stroke-dasharray: 0.1 11.9;
  animation: flow linear infinite;
  pointer-events: none;
}
</style>
