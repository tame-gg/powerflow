<script setup lang="ts">
import type { TimeSeries } from '@/components/chart/TimeChart.vue'
import { useI18n } from 'vue-i18n'

const power = usePower()
const { t } = useI18n()

const series = computed<TimeSeries[]>(() => {
  const stats = power.value.statistics ?? []
  const col = (k: keyof StatisticData) => stats.map(s => Number(s[k] ?? 0))
  const out: TimeSeries[] = []
  if (power.value.isRemote) {
    out.push({ key: 'load', name: t('node.device'), color: 'var(--other)', values: col('System Power'), stack: true })
  }
  else {
    const screen = col('Screen Power')
    const soc = col('Heatpipe Power')
    const fans = col('Fan Power')
    const other = col('System Power').map((v, i) => Math.max(0, v - screen[i] - soc[i] - fans[i]))
    out.push(
      { key: 'soc', name: t('node.soc'), color: 'var(--soc)', values: soc, stack: true },
      { key: 'screen', name: t('node.screen'), color: 'var(--screen)', values: screen, stack: true },
      { key: 'fans', name: t('node.fans'), color: 'var(--fans)', values: fans, stack: true },
      { key: 'other', name: t('node.other'), color: 'var(--other)', values: other, stack: true },
    )
  }
  if (power.value.isCharging)
    out.push({ key: 'in', name: t('node.system_in'), color: 'var(--adapter)', values: col('System In'), dashed: true })
  return out
})

const labels = computed(() => (power.value.statistics ?? []).map(s => s.time))
</script>

<template>
  <section class="pane flex flex-col gap-3 p-4">
    <header class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 class="display text-[15px] font-medium">
        {{ $t('usage.title') }}
      </h2>
      <ul class="flex flex-wrap gap-x-3 text-xs text-ink-2">
        <li v-for="s in series" :key="s.key" class="flex items-center gap-1.5">
          <i
            class="block w-2.5"
            :class="s.dashed ? 'h-0 border-t-2 border-dashed' : 'h-2.5 rounded-[3px]'"
            :style="s.dashed ? { borderColor: s.color } : { background: s.color }"
          />
          {{ s.name }}
        </li>
      </ul>
    </header>
    <div v-if="power.isLoading || (power.statistics?.length ?? 0) < 2" class="placeholder h-[150px]" />
    <TimeChart
      v-else
      class="h-[150px]"
      :series="series"
      :labels="labels"
    />
  </section>
</template>
