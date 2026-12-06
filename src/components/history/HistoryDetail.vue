<script setup lang="ts">
import type { ChargingHistory, ChargingHistoryDetail } from '@/bindings'
import type { TimeSeries } from '@/components/chart/TimeChart.vue'
import { commands } from '@/bindings'
import { useHistory } from '@/composables/useHistory'
import { duration } from '@/lib/time'
import { save } from '@tauri-apps/plugin-dialog'
import { create } from '@tauri-apps/plugin-fs'
import { error as logerror } from '@tauri-apps/plugin-log'
import { format } from 'date-fns'
import { Download, Trash2 } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

const props = defineProps<ChargingHistory>()
const { selectedItem, history } = useHistory()
const { t } = useI18n()

const isLoading = ref(true)
const error = ref<string>()
const data = computedAsync(
  () => commands.getDetailById(props.id).then((r) => {
    if (r.status === 'error') {
      error.value = r.error
      logerror(r.error)
      return null
    }
    error.value = undefined
    return r.data
  }),
  null as ChargingHistoryDetail | null,
  isLoading,
)

async function exportData() {
  const path = await save({
    title: t('history.export'),
    defaultPath: `powerflow-${format(props.timestamp * 1000, 'yyyy-MM-dd-HHmm')}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  })
  if (!path)
    return
  const file = await create(path)
  await file.write(new TextEncoder().encode(JSON.stringify(data.value)))
  await file.close()
}

async function remove() {
  await commands.deleteHistoryById(props.id)
  selectedItem.value = null
  history.update()
}

const series = computed<TimeSeries[]>(() => {
  const curve = data.value?.curve ?? []
  const col = (k: 'systemIn' | 'batteryPower' | 'systemLoad' | 'absoluteBatteryLevel') => curve.map(d => d[k])
  return [
    { key: 'level', name: t('history.battery_level'), color: 'var(--battery)', values: col('absoluteBatteryLevel'), axis: 'pct', dashed: true },
    { key: 'in', name: t('history.system_in'), color: 'var(--adapter)', values: col('systemIn') },
    { key: 'battery', name: t('history.battery_power'), color: 'var(--soc)', values: col('batteryPower').map(v => Math.max(0, v)) },
    { key: 'load', name: t('history.system_load'), color: 'var(--other)', values: col('systemLoad') },
  ]
})
const labels = computed(() => (data.value?.curve ?? []).map(d => format(d.lastUpdate * 1000, 'HH:mm')))

const facts = computed(() => {
  const d = data.value
  if (!d)
    return []
  return [
    { k: t('history.duration'), v: duration(props.chargingTime, t) },
    { k: t('history.avg_power'), v: `${d.avg.adapterPower.toFixed(1)} W` },
    { k: t('history.peak_power'), v: `${d.peak.adapterPower.toFixed(1)} W` },
    { k: t('history.rate'), v: t('history.rate_value', { rate: ((props.endLevel - props.fromLevel) / Math.max(1, props.chargingTime) * 60).toFixed(2) }) },
    { k: t('history.avg_temp'), v: `${d.avg.temperature.toFixed(1)} °C` },
    { k: t('history.peak_temp'), v: `${d.peak.temperature.toFixed(1)} °C` },
  ]
})
</script>

<template>
  <div class="h-full overflow-y-auto">
    <div v-if="isLoading" class="flex flex-col gap-4 p-6">
      <div class="placeholder h-8 w-72" />
      <div class="placeholder h-16" />
      <div class="placeholder h-56" />
    </div>

    <div v-else-if="error || !data" class="grid h-full place-content-center gap-2 px-8 text-center">
      <p class="text-danger">
        {{ $t('history.error', { error: error ?? '' }) }}
      </p>
    </div>

    <article v-else class="flex flex-col gap-6 p-6 animate-rise">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <h2 class="display text-[24px] font-medium leading-tight">
            {{ $t('history.charged', { from: fromLevel, to: endLevel }) }}
          </h2>
          <p class="mt-1 text-ink-2">
            {{ name || $t('history.unknown_device') }}.
            {{ $t('history.with', { adapter: adapterName || $t('headline.an_adapter'), date: format(timestamp * 1000, 'PPp') }) }}
          </p>
        </div>
        <div class="flex shrink-0 gap-2">
          <button class="action" @click="exportData">
            <Download :size="13" :stroke-width="2" />{{ $t('history.export') }}
          </button>
          <button class="action danger" @click="remove">
            <Trash2 :size="13" :stroke-width="2" />{{ $t('history.delete') }}
          </button>
        </div>
      </header>

      <dl class="grid grid-cols-3 gap-x-6 gap-y-4">
        <div v-for="f in facts" :key="f.k" class="flex flex-col gap-0.5">
          <dt class="text-xs text-ink-3">
            {{ f.k }}
          </dt>
          <dd class="display m-0 text-[17px] font-medium">
            {{ f.v }}
          </dd>
        </div>
      </dl>

      <section class="pane flex flex-col gap-3 p-4">
        <header class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 class="display text-[15px] font-medium">
            {{ $t('history.curve') }}
          </h3>
          <ul class="flex flex-wrap gap-x-3 text-xs text-ink-2">
            <li v-for="s in series" :key="s.key" class="flex items-center gap-1.5">
              <i
                class="block w-2.5"
                :class="s.dashed ? 'h-0 border-t-2 border-dashed' : 'h-0.5 rounded-full'"
                :style="s.dashed ? { borderColor: s.color } : { background: s.color }"
              />
              {{ s.name }}
            </li>
          </ul>
        </header>
        <TimeChart
          class="h-[220px]"
          :series="series"
          :labels="labels"
          show-pct-axis
        />
      </section>
    </article>
  </div>
</template>
