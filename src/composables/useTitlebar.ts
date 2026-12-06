import { commands } from '@/bindings'

// Names for the device sidebar: the Mac's own name, and for each paired
// device the name and connection types the backend reports.
const data = usePowerData()
const macName = ref('')
const macNameLoading = ref(true)

commands.getMacName()
  .then(name => macName.value = name || 'This Mac')
  .finally(() => macNameLoading.value = false)

const requested = new Set<string>()

watch(() => Object.keys(data.remote), (udids) => {
  for (const udid of udids) {
    if (requested.has(udid))
      continue
    requested.add(udid)
    commands.getDeviceName(udid).then((device) => {
      const remote = data.remote[udid]
      if (!remote)
        return
      remote.name = device?.[0] || remote.name || udid
      for (const i of device?.[1] ?? [])
        remote.interface.add(i)
    })
  }
}, { immediate: true })

export function useTitlebar() {
  const tab = useTab()
  const tabName = computed(() => tab.value === 'local'
    ? macName.value
    : data.remote[tab.value]?.name || tab.value)
  return {
    macName,
    macNameLoading,
    tabName,
    tabNameLoading: computed(() => tab.value === 'local' && macNameLoading.value),
  }
}
