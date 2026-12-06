<script setup lang="ts">
import type { StatusBarItem, Theme } from './bindings'
import {
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from '@/components/ui/number-field'
import { Switch } from '@/components/ui/switch'
import { open } from '@tauri-apps/plugin-shell'
import { ExternalLink } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { version } from '../package.json'
import { events } from './bindings'
import { displayVersion } from './lib/version'
import { usePreference } from './stores/preference'

const commitHash = __COMMIT_HASH__

useSetup()

const { t } = useI18n()
const loading = ref(true)
const preference = usePreference()

// Every preference change is broadcast so the main window, popover and tray
// pick it up without a restart.
preference.$tauri.start().then(() => {
  const refs = storeToRefs(preference)
  for (const key in refs) {
    const r = refs[key as keyof typeof refs]
    watch(r, () => {
      events.preferenceEvent.emit({ [key]: r.value } as any)
    })
  }
  loading.value = false
})

const themes = computed<{ value: Theme, label: string }[]>(() => [
  { value: 'system', label: t('settings.theme_system') },
  { value: 'light', label: t('settings.theme_light') },
  { value: 'dark', label: t('settings.theme_dark') },
])

const languages = [
  { value: 'en', label: 'English' },
  { value: 'zh-CN', label: '简体中文' },
]

const readings = computed<{ value: StatusBarItem, label: string }[]>(() => [
  { value: 'system', label: t('settings.system_total') },
  { value: 'screen', label: t('settings.screen_power') },
  { value: 'heatpipe', label: t('settings.heatpipe_power') },
])
</script>

<template>
  <div data-tauri-drag-region class="fixed inset-x-0 top-0 z-10 h-9" />
  <div class="h-dvh overflow-y-auto">
    <div class="mx-auto flex max-w-[540px] flex-col gap-7 px-6 pb-10 pt-12">
      <h1 class="display text-[26px] font-medium">
        {{ $t('settings.title') }}
      </h1>

      <section class="flex flex-col gap-2">
        <h2 class="display px-1 font-medium text-ink-2">
          {{ $t('settings.appearance') }}
        </h2>
        <div class="pane">
          <SettingsRow :name="$t('settings.theme')" :description="$t('settings.theme_desc')">
            <Segmented v-model="preference.theme" :options="themes" :label="$t('settings.theme')" />
          </SettingsRow>
          <SettingsRow :name="$t('settings.language')">
            <Segmented v-model="preference.language" :options="languages" :label="$t('settings.language')" />
          </SettingsRow>
          <SettingsRow :name="$t('settings.animations')" :description="$t('settings.animations_desc')">
            <div v-if="loading" class="placeholder h-[22px] w-[38px] rounded-full" />
            <Switch v-else v-model:checked="preference.animationsEnabled" :aria-label="$t('settings.animations')" />
          </SettingsRow>
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="display px-1 font-medium text-ink-2">
          {{ $t('settings.monitoring') }}
        </h2>
        <div class="pane">
          <SettingsRow :name="$t('settings.update_frequency')" :description="$t('settings.update_frequency_desc')">
            <NumberField
              v-model="preference.updateInterval"
              :format-options="{ useGrouping: false, style: 'unit', unit: 'millisecond', unitDisplay: 'short' }"
              locale="en-US"
              :min="500"
              :step="500"
              class="w-32"
              :aria-label="$t('settings.update_frequency')"
            >
              <NumberFieldContent>
                <NumberFieldDecrement />
                <NumberFieldInput />
                <NumberFieldIncrement />
              </NumberFieldContent>
            </NumberField>
          </SettingsRow>
          <SettingsRow :name="$t('settings.background_monitoring')" :description="$t('settings.background_monitoring_desc')">
            <Switch disabled checked :aria-label="$t('settings.background_monitoring')" />
          </SettingsRow>
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="display px-1 font-medium text-ink-2">
          {{ $t('settings.menu_bar') }}
        </h2>
        <div class="pane">
          <SettingsRow
            :name="$t('settings.status_bar_visible')"
            :description="preference.statusBarVisible ? $t('settings.status_bar_visible_desc') : $t('settings.status_bar_hidden_desc')"
          >
            <Switch v-model:checked="preference.statusBarVisible" :aria-label="$t('settings.status_bar_visible')" />
          </SettingsRow>
          <!-- inert: the remaining options only apply while the icon is shown -->
          <SettingsRow
            :name="$t('settings.status_bar')"
            :description="$t('settings.status_bar_desc')"
            :inert="!preference.statusBarVisible"
            class="transition-opacity duration-150"
            :class="{ 'opacity-40': !preference.statusBarVisible }"
          >
            <Segmented v-model="preference.statusBarItem" :options="readings" :label="$t('settings.status_bar')" />
          </SettingsRow>
          <SettingsRow
            :name="$t('settings.show_charging_power')"
            :description="$t('settings.show_charging_power_desc')"
            :inert="!preference.statusBarVisible"
            class="transition-opacity duration-150"
            :class="{ 'opacity-40': !preference.statusBarVisible }"
          >
            <Switch v-model:checked="preference.statusBarShowCharging" :aria-label="$t('settings.show_charging_power')" />
          </SettingsRow>
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="display px-1 font-medium text-ink-2">
          {{ $t('settings.about') }}
        </h2>
        <div class="pane flex flex-col gap-4 p-4">
          <div class="flex flex-col gap-1">
            <p class="display text-[20px] font-medium">
              Powerflow
            </p>
            <p class="text-ink-2">
              {{ $t('settings.about_desc') }}
            </p>
          </div>
          <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
            <dt class="text-ink-3">
              {{ $t('settings.version') }}
            </dt>
            <dd class="m-0 font-medium">
              {{ displayVersion(version) }}
            </dd>
            <dt class="text-ink-3">
              {{ $t('settings.build') }}
            </dt>
            <dd class="m-0 flex items-center gap-3">
              <span class="font-medium">{{ commitHash.slice(0, 7) }}</span>
              <button
                class="flex items-center gap-1 rounded text-accent hover:underline"
                @click="open(`https://github.com/tame-gg/powerflow/commit/${commitHash}`)"
              >
                {{ $t('settings.view_commit') }}<ExternalLink :size="12" :stroke-width="2" />
              </button>
            </dd>
            <dt class="text-ink-3">
              {{ $t('settings.source') }}
            </dt>
            <dd class="m-0">
              <button
                class="flex items-center gap-1 rounded text-accent hover:underline"
                @click="open('https://github.com/tame-gg/powerflow')"
              >
                tame-gg/powerflow<ExternalLink :size="12" :stroke-width="2" />
              </button>
            </dd>
          </dl>
        </div>
      </section>

      <p class="text-center text-xs text-ink-3">
        © 2026 tame.gg
      </p>
    </div>
  </div>
</template>
