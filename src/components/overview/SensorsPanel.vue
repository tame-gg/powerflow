<script setup lang="ts">
import { flowValues, watts } from '@/lib/flow'
import { ChevronRight } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

const power = usePower()
const { t } = useI18n()

// Apple documents none of the SMC power keys. These are the ones with a
// public, community-established meaning:
//   PSTR, PDTR      Asahi Linux hwmon-common.dtsi, Stats
//   PPBR            Stats ("Battery")
//   PHPC            Asahi Linux hwmon-laptop.dtsi ("Heatpipe Power")
//   PDBR            Stats and macpow: display backlight on M1–M4
//   PU1R, PU2R      Stats ("Thunderbolt Left", "Thunderbolt Right")
//   PMVR            Asahi Linux hwmon-common.dtsi ("3.8 V Rail Power")
// Every other key is shown by its code only: a guessed name would mislead.
const PUBLIC_NAMES = ['PSTR', 'PDTR', 'PPBR', 'PHPC', 'PDBR', 'PU1R', 'PU2R', 'PMVR']

const fans = computed(() => power.value.fans ?? [])
const railMap = computed(() => new Map((power.value.rails ?? []).map(r => [r.key, r.watts])))

// What "Other" in the flow is made of. Only the Thunderbolt ports are both
// publicly identified and outside the SoC, screen and fans; the rest of
// "Other" has no separate sensor, so it is shown as one remainder.
const other = computed(() => power.value.isLoading ? 0 : flowValues(power.value).other)
const inside = computed(() => {
  const ports = [
    { key: 'PU1R', name: t('inside.tb_left'), watts: railMap.value.get('PU1R') },
    { key: 'PU2R', name: t('inside.tb_right'), watts: railMap.value.get('PU2R') },
  ].filter((p): p is { key: string, name: string, watts: number } => p.watts !== undefined)
  const measured = Math.min(other.value, ports.reduce((s, p) => s + Math.max(0, p.watts), 0))
  return {
    rows: [
      ...ports.map(p => ({ ...p, desc: t('inside.tb_desc'), watts: Math.max(0, p.watts) })),
      { key: 'rest', name: t('inside.rest'), desc: t('inside.rest_desc'), watts: Math.max(0, other.value - measured) },
    ],
  }
})

const raw = computed(() => {
  const rails = power.value.rails ?? []
  return {
    named: PUBLIC_NAMES
      .filter(k => railMap.value.has(k))
      .map(k => ({ key: k, name: t(`rails.${k}`), watts: railMap.value.get(k)! })),
    unnamed: rails.filter(r => !PUBLIC_NAMES.includes(r.key)),
  }
})
const showRaw = ref(false)
</script>

<template>
  <section v-if="!power.isRemote && (fans.length || raw.named.length)" class="pane flex flex-col gap-6 p-4">
    <div v-if="fans.length" class="flex flex-col gap-3">
      <h2 class="display text-[15px] font-medium">
        {{ $t('sensors.fans') }}
      </h2>
      <div
        v-for="(fan, i) in fans"
        :key="i"
        class="grid grid-cols-[72px_minmax(0,1fr)_auto_64px] items-center gap-x-4"
      >
        <span class="text-ink-2">{{ fans.length === 2 ? (i ? $t('sensors.fan_right') : $t('sensors.fan_left')) : $t('sensors.fan', { n: i + 1 }) }}</span>
        <span class="relative h-1.5 rounded-full bg-track" aria-hidden="true">
          <i
            class="absolute inset-y-0 left-0 rounded-full bg-fans transition-[width] duration-500 ease-orbit"
            :style="{ width: `${fan.maxRpm ? Math.min(100, fan.rpm / fan.maxRpm * 100) : 0}%` }"
          />
        </span>
        <span class="text-right">
          <span class="font-medium">{{ Math.round(fan.rpm).toLocaleString() }}</span>
          <span class="ml-1 text-ink-3">{{ $t('sensors.rpm_of', { max: Math.round(fan.maxRpm).toLocaleString() }) }}</span>
        </span>
        <span class="figure text-right text-[14px]">≈{{ watts(fan.power) }}<span class="unit"> W</span></span>
      </div>
      <p class="text-xs text-ink-3">
        {{ $t('sensors.fan_note') }}
      </p>
    </div>

    <div class="flex flex-col gap-3">
      <header class="flex items-baseline justify-between gap-4">
        <h2 class="display text-[15px] font-medium">
          {{ $t('inside.title') }}
        </h2>
        <span class="figure text-[15px]">{{ watts(other) }}<span class="unit"> W</span></span>
      </header>
      <ul class="flex flex-col gap-3">
        <li
          v-for="row in inside.rows"
          :key="row.key"
          class="grid grid-cols-[minmax(0,1fr)_minmax(80px,30%)_64px] items-center gap-x-4"
        >
          <span class="flex min-w-0 flex-col">
            <span class="font-medium">{{ row.name }}</span>
            <span class="text-xs text-ink-3">{{ row.desc }}</span>
          </span>
          <span class="relative h-1.5 rounded-full bg-track" aria-hidden="true">
            <i
              class="absolute inset-y-0 left-0 rounded-full bg-other transition-[width] duration-500 ease-orbit"
              :style="{ width: `${other > 0 ? Math.min(100, row.watts / other * 100) : 0}%` }"
            />
          </span>
          <span class="figure text-right text-[14px]">{{ watts(row.watts, row.watts < 1 ? 2 : 1) }}<span class="unit"> W</span></span>
        </li>
      </ul>
    </div>

    <div class="flex flex-col gap-3">
      <button
        class="flex w-fit items-center gap-1.5 rounded text-ink-2 hover:text-ink"
        :aria-expanded="showRaw"
        @click="showRaw = !showRaw"
      >
        <ChevronRight
          :size="14"
          :stroke-width="2"
          class="transition-transform duration-150"
          :class="{ 'rotate-90': showRaw }"
        />
        <span class="font-medium">{{ $t('sensors.raw', { n: raw.named.length + raw.unnamed.length }) }}</span>
      </button>
      <template v-if="showRaw">
        <dl class="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-6 gap-y-1.5 animate-rise">
          <div v-for="r in raw.named" :key="r.key" class="flex items-baseline justify-between gap-3">
            <dt class="truncate">
              {{ r.name }} <span class="text-xs text-ink-4">{{ r.key }}</span>
            </dt>
            <dd class="m-0 font-medium">
              {{ watts(r.watts, 2) }} W
            </dd>
          </div>
          <div v-for="r in raw.unnamed" :key="r.key" class="flex items-baseline justify-between gap-3">
            <dt class="display text-ink-3">
              {{ r.key }}
            </dt>
            <dd class="m-0 text-ink-2">
              {{ watts(r.watts, 2) }} W
            </dd>
          </div>
        </dl>
        <p class="max-w-[72ch] text-xs text-ink-3">
          {{ $t('sensors.raw_note') }}
        </p>
      </template>
    </div>
  </section>
</template>
