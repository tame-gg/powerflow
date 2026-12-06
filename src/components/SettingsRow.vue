<script setup lang="ts">
defineProps<{
  name: string
  description?: string
}>()
</script>

<template>
  <div class="flex min-h-14 items-center justify-between gap-6 px-4 py-3 [&+&]:border-t [&+&]:border-line">
    <div class="flex min-w-0 flex-col gap-0.5">
      <span class="font-medium">{{ name }}</span>
      <span v-if="description" class="text-xs text-ink-3">{{ description }}</span>
    </div>
    <div class="shrink-0">
      <slot />
    </div>
  </div>
</template>
