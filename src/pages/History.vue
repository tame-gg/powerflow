<script setup lang="ts">
import type { ChargingHistory } from '@/bindings'
import { events } from '@/bindings'
import { useHistory } from '@/composables/useHistory'
import { PlugZap } from 'lucide-vue-next'

const { selectedItem, history: { data, isLoading, update } } = useHistory()

onMounted(() => {
  update()
  const unlisten = events.historyRecordedEvent.listen(() => update())
  onScopeDispose(() => unlisten.then(f => f()))
})

// Open the latest session by default so the page is never half empty.
watch(data, (list) => {
  if (list?.length && !list.some(h => h.id === selectedItem.value?.id))
    selectedItem.value = list[0]
}, { immediate: true })
</script>

<template>
  <div class="flex h-full flex-col pt-[--drag-h]">
    <div v-if="!isLoading && !data?.length" class="grid flex-1 place-content-center justify-items-center gap-3 px-8 pb-16 text-center">
      <PlugZap :size="28" :stroke-width="1.5" class="text-ink-3" />
      <h1 class="display text-[20px] font-medium">
        {{ $t('history.empty_title') }}
      </h1>
      <p class="max-w-[44ch] text-ink-2">
        {{ $t('history.empty_body') }}
      </p>
    </div>

    <div v-else class="flex min-h-0 flex-1">
      <section class="flex w-[264px] shrink-0 flex-col">
        <h1 class="display px-5 pb-3 text-[20px] font-medium">
          {{ $t('history.title') }}
        </h1>
        <div class="flex flex-col gap-1 overflow-y-auto px-2.5 pb-4">
          <template v-if="isLoading">
            <div v-for="i in 4" :key="i" class="placeholder h-[68px]" />
          </template>
          <HistoryListItem
            v-for="item in (data ?? []) as ChargingHistory[]"
            v-else
            :key="item.id"
            v-bind="item"
            :selected="selectedItem?.id === item.id"
            @click="selectedItem = item"
          />
        </div>
      </section>

      <div class="min-w-0 flex-1">
        <HistoryDetail
          v-if="selectedItem"
          :key="selectedItem.id"
          v-bind="selectedItem"
        />
        <p v-else class="grid h-full place-items-center text-ink-3">
          {{ $t('history.pick') }}
        </p>
      </div>
    </div>
  </div>
</template>
