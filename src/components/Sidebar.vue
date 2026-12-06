<script setup lang="ts">
import type { NormalizedResource } from '@/bindings'
import { commands } from '@/bindings'
import { watts } from '@/lib/flow'
import { History, Laptop, Settings2, Smartphone } from 'lucide-vue-next'

const tab = useTab()
const data = usePowerData()
const { macName } = useTitlebar()
const route = useRoute()
const router = useRouter()

interface Row {
  id: string
  name: string
  remote: boolean
  offline: boolean
  reading: NormalizedResource | null
}

const rows = computed<Row[]>(() => {
  const ready = (d: NormalizedResource) => (Object.keys(d).length ? d : null)
  return [
    { id: 'local', name: macName.value, remote: false, offline: false, reading: ready(data.local.data) },
    ...Object.entries(data.remote).map(([id, d]) => ({
      id,
      name: d.name || id,
      remote: true,
      offline: d.offline,
      reading: ready(d.data),
    })),
  ]
})

function select(id: string) {
  tab.value = id
  if (route.path !== '/')
    router.push('/')
}

const onHistory = computed(() => route.path === '/history')
</script>

<template>
  <nav class="flex w-[--sidebar-w] shrink-0 flex-col bg-rail px-2.5 pb-3" :aria-label="$t('nav.label')">
    <div data-tauri-drag-region class="h-[--drag-h] shrink-0" />

    <div class="flex flex-col gap-1">
      <button
        v-for="row in rows"
        :key="row.id"
        class="grid grid-cols-[16px_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 rounded-[10px] px-2.5 py-2 text-left transition-colors duration-100"
        :class="tab === row.id && !onHistory ? 'bg-raise' : 'hover:bg-hover'"
        :aria-current="tab === row.id && !onHistory ? 'page' : undefined"
        @click="select(row.id)"
      >
        <component
          :is="row.remote ? Smartphone : Laptop"
          :size="15"
          :stroke-width="1.75"
          :class="tab === row.id && !onHistory ? 'text-accent' : 'text-ink-3'"
        />
        <span class="truncate font-medium">
          <span v-if="!row.name" class="placeholder inline-block h-3 w-24 align-middle" />
          {{ row.name }}
        </span>
        <span />
        <span v-if="row.offline" class="text-xs text-ink-3">{{ $t('status.offline') }}</span>
        <span v-else-if="row.reading" class="flex items-center gap-2 text-xs text-ink-3">
          <BatteryGlyph :level="row.reading.batteryLevel" :charging="row.reading.isCharging" :width="20" />
          <span>{{ Math.round(row.reading.batteryLevel) }}%</span>
          <span class="ml-auto">{{ watts(row.reading.isCharging ? row.reading.systemIn : row.reading.systemLoad) }} W</span>
        </span>
        <span v-else class="placeholder h-3 w-20" />
      </button>
    </div>

    <div class="mt-auto flex flex-col gap-1">
      <button
        class="flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 transition-colors duration-100"
        :class="onHistory ? 'bg-raise' : 'hover:bg-hover'"
        :aria-current="onHistory ? 'page' : undefined"
        @click="router.push('/history')"
      >
        <History :size="15" :stroke-width="1.75" :class="onHistory ? 'text-accent' : 'text-ink-3'" />
        <span class="font-medium">{{ $t('nav.history') }}</span>
      </button>
      <button
        class="flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 transition-colors duration-100 hover:bg-hover"
        @click="commands.openSettings()"
      >
        <Settings2 :size="15" :stroke-width="1.75" class="text-ink-3" />
        <span class="font-medium">{{ $t('nav.settings') }}</span>
      </button>
    </div>
  </nav>
</template>
