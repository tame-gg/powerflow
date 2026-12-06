<script setup lang="ts">
// Time series in the flow palette. `stack` series pile up as bands (what the
// system is spending), plain series draw as lines on top (what is coming in).
// Series on the `pct` axis are scaled 0–100 against a right-hand axis.
import type { Pt } from '@/lib/path'
import { band, line, niceMax } from '@/lib/path'

export interface TimeSeries {
  key: string
  name: string
  color: string
  values: number[]
  stack?: boolean
  dashed?: boolean
  axis?: 'w' | 'pct'
}

const props = withDefaults(defineProps<{
  series: TimeSeries[]
  labels: string[]
  showPctAxis?: boolean
}>(), {
  showPctAxis: false,
})

const el = useTemplateRef<HTMLDivElement>('el')
const { width, height } = useElementSize(el)
const hover = ref<number | null>(null)

const PAD_L = 44
const PAD_T = 8
const PAD_B = 22
const padR = computed(() => (props.showPctAxis ? 38 : 6))

const n = computed(() => Math.max(2, ...props.series.map(s => s.values.length)))
const W = computed(() => Math.max(0, width.value - PAD_L - padR.value))
const H = computed(() => Math.max(0, height.value - PAD_T - PAD_B))

const stacked = computed(() => props.series.filter(s => s.stack))
const lines = computed(() => props.series.filter(s => !s.stack))

// cumulative tops per stacked series
const cums = computed(() => {
  const out: number[][] = []
  stacked.value.forEach((s, i) => {
    out.push(s.values.map((v, j) => (i ? out[i - 1][j] ?? 0 : 0) + Math.max(0, v || 0)))
  })
  return out
})

const top = computed(() => niceMax(Math.max(
  0.5,
  ...(cums.value[cums.value.length - 1] ?? []),
  ...lines.value.filter(s => s.axis !== 'pct').flatMap(s => s.values),
) * 1.08))

const x = (i: number) => PAD_L + (i / (n.value - 1)) * W.value
function y(v: number, axis: 'w' | 'pct' = 'w') {
  const max = axis === 'pct' ? 100 : top.value
  return PAD_T + (1 - Math.min(1, Math.max(0, v) / max)) * H.value
}
function pts(vals: number[], axis: 'w' | 'pct' = 'w'): Pt[] {
  return vals.map((v, i) => [x(i + n.value - vals.length), y(v, axis)])
}

const bands = computed(() => stacked.value.map((s, i) => {
  const upper = pts(cums.value[i])
  const lower = i ? pts(cums.value[i - 1]) : upper.map(([px]) => [px, y(0)] as Pt)
  return { s, fill: band(upper, lower), edge: line(upper) }
}))

const ticks = computed(() => [0, 0.5, 1].map(f => ({ f, y: y(top.value * f) })))

function fmt(v: number) {
  return v >= 10 || Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1)
}

const idx = computed(() => {
  if (hover.value === null || W.value <= 0)
    return null
  return Math.max(0, Math.min(n.value - 1, Math.round(((hover.value - PAD_L) / W.value) * (n.value - 1))))
})

function valueAt(s: TimeSeries, i: number) {
  return s.values[i - (n.value - s.values.length)]
}

function onMove(e: MouseEvent) {
  hover.value = e.clientX - (e.currentTarget as Element).getBoundingClientRect().left
}
</script>

<template>
  <div ref="el" class="relative w-full">
    <svg
      v-if="width > 0 && height > 0"
      class="absolute inset-0"
      :width="width"
      :height="height"
      @mousemove="onMove"
      @mouseleave="hover = null"
    >
      <g v-for="t in ticks" :key="t.f">
        <line
          :x1="PAD_L"
          :x2="PAD_L + W"
          :y1="Math.round(t.y) + 0.5"
          :y2="Math.round(t.y) + 0.5"
          :stroke="t.f === 0 ? 'var(--line-2)' : 'var(--line)'"
          :stroke-dasharray="t.f === 0 ? undefined : '2 4'"
        />
        <text
          :x="PAD_L - 8"
          :y="t.y + 4"
          text-anchor="end"
          font-size="11"
          fill="var(--ink-3)"
        >{{ fmt(top * t.f) }}<tspan v-if="t.f === 1" font-size="10"> W</tspan></text>
        <text
          v-if="showPctAxis"
          :x="PAD_L + W + 8"
          :y="t.y + 4"
          font-size="11"
          fill="var(--ink-3)"
        >{{ 100 * t.f }}%</text>
      </g>

      <g v-for="b in bands" :key="b.s.key">
        <path :d="b.fill" :fill="b.s.color" fill-opacity="0.42" />
        <path
          :d="b.edge"
          fill="none"
          :stroke="b.s.color"
          stroke-width="1.25"
        />
      </g>

      <path
        v-for="s in lines"
        :key="s.key"
        :d="line(pts(s.values, s.axis))"
        fill="none"
        :stroke="s.color"
        stroke-width="1.75"
        stroke-linecap="round"
        :stroke-dasharray="s.dashed ? '4 4' : undefined"
      />

      <text
        :x="PAD_L"
        :y="height - 4"
        font-size="11"
        fill="var(--ink-3)"
      >{{ labels[0] }}</text>
      <text
        :x="PAD_L + W"
        :y="height - 4"
        font-size="11"
        text-anchor="end"
        fill="var(--ink-3)"
      >{{ labels[labels.length - 1] }}</text>

      <g v-if="idx !== null" class="pointer-events-none">
        <line
          :x1="Math.round(x(idx)) + 0.5"
          :x2="Math.round(x(idx)) + 0.5"
          :y1="PAD_T"
          :y2="PAD_T + H"
          stroke="var(--ink-3)"
        />
        <template v-for="(s, si) in stacked" :key="s.key">
          <circle
            v-if="cums[si][idx - (n - s.values.length)] !== undefined"
            :cx="x(idx)"
            :cy="y(cums[si][idx - (n - s.values.length)])"
            r="3"
            :fill="s.color"
          />
        </template>
        <template v-for="s in lines" :key="s.key">
          <circle
            v-if="valueAt(s, idx) !== undefined"
            :cx="x(idx)"
            :cy="y(valueAt(s, idx), s.axis)"
            r="3.5"
            :fill="s.color"
          />
        </template>
      </g>
    </svg>

    <div
      v-if="idx !== null"
      class="menu pointer-events-none absolute z-10 flex min-w-40 flex-col gap-1 px-3 py-2 text-xs"
      :style="{
        top: `${PAD_T}px`,
        ...(x(idx) > width / 2 ? { right: `${width - x(idx) + 12}px` } : { left: `${x(idx) + 12}px` }),
      }"
    >
      <span class="text-ink-3">{{ labels[idx - (n - labels.length)] }}</span>
      <template v-for="s in [...series].reverse()" :key="s.key">
        <span v-if="valueAt(s, idx) !== undefined" class="flex items-center gap-2 whitespace-nowrap">
          <i class="size-2 rounded-full" :style="{ background: s.color }" />
          <span class="flex-1 text-ink-2">{{ s.name }}</span>
          <b class="display font-medium">{{ valueAt(s, idx).toFixed(1) }}{{ s.axis === 'pct' ? '%' : ' W' }}</b>
        </span>
      </template>
    </div>
  </div>
</template>
