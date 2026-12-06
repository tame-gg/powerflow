<script setup lang="ts">
const power = usePower()
const flow = usePowerFlow()
const { preference } = usePreferenceAsync()
</script>

<template>
  <div class="h-full overflow-y-auto">
    <div class="mx-auto flex max-w-[960px] flex-col gap-6 px-8 pb-8 pt-[--drag-h]">
      <Headline />

      <section class="h-[248px]" :aria-label="$t('flow.title')">
        <div v-if="power.isLoading" class="placeholder h-full" />
        <FlowDiagram
          v-else
          :model="flow"
          :animate="preference.animationsEnabled"
        />
      </section>

      <div class="grid gap-4 min-[860px]:grid-cols-[minmax(0,1.45fr)_minmax(260px,1fr)]">
        <UsagePanel />
        <BatteryPanel />
      </div>

      <SensorsPanel />
    </div>
  </div>
</template>
