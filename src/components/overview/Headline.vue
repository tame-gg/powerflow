<script setup lang="ts">
import { useTimeAgoOptions } from '@/lib/i18n'
import { clockIn, duration, isKnownDuration } from '@/lib/time'
import NumberFlow from '@number-flow/vue'
import { useI18n } from 'vue-i18n'

const power = usePower()
const raw = usePowerRaw()
const { tabName } = useTitlebar()
const { preference } = usePreferenceAsync()
const { t } = useI18n()

const figure = computed(() => power.value.isCharging ? power.value.systemIn : power.value.systemLoad)
const full = computed(() => power.value.isCharging && power.value.batteryLevel >= 100)

// Click the remaining time to flip between "1 h 22 min" and "at 14:32".
const asClock = ref(false)
const remaining = computed(() => {
  const secs = power.value.timeRemain?.secs
  if (!isKnownDuration(secs))
    return null
  return asClock.value ? clockIn(secs) : duration(secs, t)
})

const updated = useTimeAgo(computed(() => (power.value.lastUpdate ?? 0) * 1000), useTimeAgoOptions())
const offline = computed(() => !raw.value.isLocal && raw.value.offline)
</script>

<template>
  <header class="flex flex-col gap-3">
    <h1 class="display flex items-center gap-2 text-[15px] font-medium text-ink-2">
      <span v-if="!tabName" class="placeholder inline-block h-4 w-32" />
      {{ tabName }}
      <span
        v-if="power.isRemote"
        class="size-1.5 rounded-full"
        :class="offline ? 'bg-ink-4' : 'bg-ok'"
        :title="offline ? $t('status.offline') : $t('status.connected')"
      />
    </h1>

    <div v-if="power.isLoading" class="placeholder h-[60px] w-64" />
    <p v-else class="figure text-[60px]">
      <NumberFlow
        v-if="preference.animationsEnabled"
        :value="figure"
        :format="{ minimumFractionDigits: 1, maximumFractionDigits: 1 }"
      />
      <span v-else>{{ figure.toFixed(1) }}</span>
      <span class="unit text-[28px]"> W</span>
    </p>

    <p v-if="!power.isLoading" class="max-w-[62ch] text-[14px] leading-[21px] text-ink-2">
      <template v-if="offline">
        {{ $t('headline.offline', { ago: updated }) }}
      </template>
      <template v-else-if="full">
        {{ $t('headline.full', { adapter: power.adapterName || $t('headline.an_adapter') }) }}
      </template>
      <template v-else-if="power.isCharging">
        {{ $t('headline.charging', { adapter: power.adapterName || $t('headline.an_adapter') }) }}
      </template>
      <template v-else>
        {{ $t('headline.on_battery') }}
      </template>
      <template v-if="!offline && !full">
        {{ ' ' }}
        <button
          v-if="remaining"
          class="rounded font-medium text-ink underline decoration-ink-4 decoration-dotted underline-offset-4 hover:decoration-ink-2"
          :title="$t('headline.toggle_time')"
          @click="asClock = !asClock"
        >
          {{ asClock
            ? $t(power.isCharging ? 'headline.full_at' : 'headline.empty_at', { time: remaining })
            : $t(power.isCharging ? 'headline.until_full' : 'headline.left', { time: remaining }) }}
        </button>
        <span v-else class="text-ink-3">{{ $t('headline.estimating') }}</span>
      </template>
      <span v-if="power.isRemote && !offline" class="ml-1 text-ink-3">{{ $t('headline.updated', { ago: updated }) }}</span>
    </p>
  </header>
</template>
