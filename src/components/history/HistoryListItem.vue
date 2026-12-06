<script setup lang="ts">
import type { ChargingHistory } from '@/bindings'
import { useTimeAgoOptions } from '@/lib/i18n'
import { duration } from '@/lib/time'
import { Laptop, Smartphone } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

const props = defineProps<ChargingHistory & { selected?: boolean }>()
const { t } = useI18n()
const ended = useTimeAgo((props.timestamp + props.chargingTime) * 1000, useTimeAgoOptions())
</script>

<template>
  <button
    class="grid w-full grid-cols-[16px_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 rounded-[10px] px-2.5 py-2.5 text-left transition-colors duration-100"
    :class="selected ? 'bg-raise' : 'hover:bg-hover'"
    :aria-pressed="selected"
  >
    <component
      :is="isRemote ? Smartphone : Laptop"
      :size="15"
      :stroke-width="1.75"
      class="mt-px"
      :class="selected ? 'text-accent' : 'text-ink-3'"
    />
    <span class="flex items-baseline justify-between gap-2">
      <span class="font-medium">{{ $t('history.range', { from: fromLevel, to: endLevel }) }}</span>
      <span class="shrink-0 text-xs text-ink-3">{{ duration(chargingTime, t) }}</span>
    </span>
    <span />
    <!-- the charge this session added, drawn on a 0–100% track -->
    <span class="relative h-1.5 rounded-full bg-track" aria-hidden="true">
      <i
        class="absolute inset-y-0 rounded-full bg-battery"
        :style="{ left: `${fromLevel}%`, width: `${Math.max(1, endLevel - fromLevel)}%` }"
      />
    </span>
    <span />
    <span class="truncate text-xs text-ink-3">{{ name || $t('history.unknown_device') }}, {{ ended }}</span>
  </button>
</template>
