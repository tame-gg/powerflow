import type { FlowModel } from '@/lib/flow'
import { buildFlow, flowValues } from '@/lib/flow'

// The current device's reading as a flow model, eased between ticks when
// animations are on.
export function usePowerFlow() {
  const power = usePower()
  const { preference } = usePreferenceAsync()

  const target = computed(() => power.value.isLoading
    ? flowValues({ isCharging: false, isRemote: false, systemIn: 0, systemLoad: 0, efficiencyLoss: 0, brightnessPower: 0, heatpipePower: 0 })
    : flowValues(power.value))

  const eased = useTweened(target, () => preference.animationsEnabled)
  return computed<FlowModel>(() => buildFlow(eased.value))
}
