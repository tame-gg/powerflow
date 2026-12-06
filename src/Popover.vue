<script setup lang="ts">
import type { FlowKey } from '@/lib/flow'
import { commands } from '@/bindings'
import { watts } from '@/lib/flow'
import { duration, isKnownDuration } from '@/lib/time'
import NumberFlow from '@number-flow/vue'
import { useI18n } from 'vue-i18n'

useSetup()

const power = usePower()
const flow = usePowerFlow()
const { tabName } = useTitlebar()
const { preference } = usePreferenceAsync()
const { t } = useI18n()

const figure = computed(() => power.value.isCharging ? power.value.systemIn : power.value.systemLoad)

const names = computed<Partial<Record<FlowKey, string>>>(() => ({
  screen: t('node.screen'),
  soc: t('node.soc'),
  fans: t('node.fans'),
  other: t('node.other'),
  device: t('node.device'),
  batteryIn: t('node.battery'),
  loss: t('node.loss'),
}))

const status = computed(() => {
  if (power.value.isCharging && power.value.batteryLevel >= 100)
    return t('status.fully_charged')
  const secs = power.value.timeRemain?.secs
  if (isKnownDuration(secs))
    return t(power.value.isCharging ? 'headline.until_full' : 'headline.left', { time: duration(secs, t) }).replace(/\.$/, '')
  return power.value.isCharging ? t('status.charging') : t('status.on_battery')
})
</script>

<template>
  <button
    class="flex h-screen w-full flex-col gap-3 overflow-hidden rounded-[14px] border border-line-2 px-4 pb-3.5 pt-3 text-left"
    style="background: var(--sky)"
    :title="$t('popover.open')"
    @click="commands.openApp()"
  >
    <div class="flex w-full items-center justify-between gap-3 text-xs text-ink-2">
      <span class="truncate font-medium">{{ tabName }}</span>
      <span v-if="!power.isLoading" class="flex shrink-0 items-center gap-1.5">
        <BatteryGlyph :level="power.batteryLevel" :charging="power.isCharging" :width="20" />
        {{ Math.round(power.batteryLevel) }}%
      </span>
    </div>

    <div v-if="power.isLoading" class="placeholder h-10 w-40" />
    <div v-else class="flex items-baseline gap-2">
      <p class="figure text-[40px]">
        <NumberFlow
          v-if="preference.animationsEnabled"
          :value="figure"
          :format="{ minimumFractionDigits: 1, maximumFractionDigits: 1 }"
        />
        <span v-else>{{ figure.toFixed(1) }}</span>
        <span class="unit text-[20px]"> W</span>
      </p>
      <span class="text-ink-3">{{ power.isCharging ? $t('popover.coming_in') : $t('popover.in_use') }}</span>
    </div>

    <template v-if="!power.isLoading && flow.total > 0">
      <div class="flex h-2.5 w-full gap-[3px]" aria-hidden="true">
        <i
          v-for="n in flow.sinks"
          :key="n.key"
          class="h-full min-w-[3px] rounded-full transition-[flex-grow] duration-500 ease-orbit"
          :style="{ flexGrow: n.value, background: `var(--${n.color})` }"
        />
      </div>
      <ul class="grid w-full grid-cols-3 gap-x-3 gap-y-1 text-xs">
        <li v-for="n in flow.sinks" :key="n.key" class="flex min-w-0 items-center gap-1.5">
          <i class="size-2 shrink-0 rounded-full" :style="{ background: `var(--${n.color})` }" />
          <span class="truncate text-ink-2">{{ names[n.key] }}</span>
          <span class="ml-auto font-medium">{{ n.estimate ? "≈" : "" }}{{ watts(n.value) }}</span>
        </li>
      </ul>
    </template>

    <p v-if="!power.isLoading" class="mt-auto w-full truncate text-xs text-ink-3">
      {{ status }}
    </p>
  </button>
</template>

<style>
html,
body {
  background: transparent !important;
}
</style>
