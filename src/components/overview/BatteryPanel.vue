<script setup lang="ts">
const power = usePower()

const health = computed(() => {
  const { maxCapacity, designCapacity } = power.value
  return designCapacity ? (maxCapacity / designCapacity) * 100 : null
})
const n = (v: number) => v.toLocaleString()
</script>

<template>
  <section class="pane flex flex-col gap-4 p-4">
    <h2 class="display text-[15px] font-medium">
      {{ $t('battery.title') }}
    </h2>

    <div v-if="power.isLoading" class="placeholder h-[150px]" />
    <template v-else>
      <div class="flex items-center gap-4">
        <BatteryGlyph :level="power.batteryLevel" :charging="power.isCharging" :width="64" />
        <p class="figure text-[32px]">
          {{ Math.round(power.batteryLevel) }}<span class="unit text-[18px]">%</span>
        </p>
      </div>

      <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
        <template v-if="health !== null">
          <dt class="text-ink-3">
            {{ $t('battery.health') }}
          </dt>
          <dd class="m-0 text-right">
            <span class="font-medium">{{ health.toFixed(1) }}%</span>
            <span class="ml-1.5 text-ink-3">{{ $t('battery.of_design', { max: n(power.maxCapacity), design: n(power.designCapacity!) }) }}</span>
          </dd>
        </template>
        <dt class="text-ink-3">
          {{ $t('battery.charge') }}
        </dt>
        <dd class="m-0 text-right font-medium">
          {{ n(power.currentCapacity) }} mAh
        </dd>
        <dt class="text-ink-3">
          {{ $t('battery.cycles') }}
        </dt>
        <dd class="m-0 text-right font-medium">
          {{ n(power.cycleCount) }}
        </dd>
        <dt class="text-ink-3">
          {{ $t('battery.temperature') }}
        </dt>
        <dd class="m-0 text-right font-medium" :class="{ 'text-warn': power.temperature >= 40 }">
          {{ power.temperature.toFixed(1) }} °C
        </dd>
        <template v-if="power.isCharging && power.adapterWatts">
          <dt class="text-ink-3">
            {{ $t('battery.adapter') }}
          </dt>
          <dd class="m-0 text-right">
            <span class="font-medium">{{ power.adapterWatts }} W</span>
            <span class="ml-1.5 text-ink-3">{{ $t('battery.adapter_rating', { v: power.adapterVoltage.toFixed(0), a: power.adapterAmperage.toFixed(2) }) }}</span>
          </dd>
        </template>
      </dl>
    </template>
  </section>
</template>
