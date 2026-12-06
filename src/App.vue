<script setup lang="ts">
useSetup()
</script>

<template>
  <div class="flex h-screen">
    <Sidebar />
    <main class="relative min-w-0 flex-1">
      <div data-tauri-drag-region class="absolute inset-x-0 top-0 z-10 h-[--drag-h]" />
      <RouterView v-slot="{ Component, route }">
        <Transition
          mode="out-in"
          enter-from-class="opacity-0"
          leave-to-class="opacity-0"
          enter-active-class="transition-opacity duration-150 ease-out"
          leave-active-class="transition-opacity duration-100 ease-in"
        >
          <Component :is="Component" :key="route.path" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>
