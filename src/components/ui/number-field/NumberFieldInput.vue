<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import { NumberFieldInput } from 'radix-vue'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <NumberFieldInput
    data-slot="input"
    :class="cn('flex h-7 w-full rounded-lg border-0 bg-track px-0 py-0 text-center text-xs font-medium text-ink shadow-none placeholder:text-ink-4 focus:ring-2 focus:ring-accent disabled:text-ink-4', props.class)"
  />
</template>
