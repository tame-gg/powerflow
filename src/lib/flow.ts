// Turns one power reading into a three-column flow: where power comes from,
// the system it passes through, and where it ends up. Every value is in watts.
//
//   sources        hub        sinks
//   adapter  ─┐            ┌─ screen
//             ├─ system ───┼─ soc
//   battery  ─┘            ├─ fans       (estimated from fan speed)
//                          ├─ other      (or one "device" sink for an iPhone)
//                          ├─ battery    (charging)
//                          └─ loss       (adapter conversion loss)
//
// The hub's total is both the sum of the sources and the sum of the sinks,
// so the diagram balances: adapter + battery out = load + battery in + loss.
// Screen, SoC and fans are carved out of the system load; "other" is what's
// left of it.

export type FlowKey = 'adapter' | 'batteryOut' | 'screen' | 'soc' | 'fans' | 'other' | 'device' | 'batteryIn' | 'loss'

export interface FlowNode {
  key: FlowKey
  value: number
  /** CSS color token name from theme.css */
  color: 'adapter' | 'battery' | 'screen' | 'soc' | 'fans' | 'other' | 'loss'
  /** Modelled rather than measured; shown with a ≈ */
  estimate?: boolean
}

export interface FlowModel {
  sources: FlowNode[]
  sinks: FlowNode[]
  total: number
}

export interface FlowInput {
  isCharging: boolean
  isRemote: boolean
  systemIn: number
  systemLoad: number
  efficiencyLoss: number
  brightnessPower: number
  heatpipePower: number
  fanPower?: number
}

/** Below this a node is noise and is left out of the diagram. */
export const FLOW_EPSILON = 0.05

const pos = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0)

export function flowValues(p: FlowInput): Record<FlowKey, number> {
  const load = pos(p.systemLoad)
  const input = p.isCharging ? pos(p.systemIn) : 0
  const screen = p.isRemote ? 0 : Math.min(pos(p.brightnessPower), load)
  const soc = p.isRemote ? 0 : Math.min(pos(p.heatpipePower), load - screen)
  const fans = p.isRemote ? 0 : Math.min(pos(p.fanPower ?? 0), load - screen - soc)
  return {
    adapter: p.isCharging ? input + pos(p.efficiencyLoss) : 0,
    batteryOut: pos(load - input),
    screen,
    soc,
    fans,
    other: p.isRemote ? 0 : pos(load - screen - soc - fans),
    device: p.isRemote ? load : 0,
    batteryIn: pos(input - load),
    loss: p.isCharging ? pos(p.efficiencyLoss) : 0,
  }
}

const COLORS: Record<FlowKey, FlowNode['color']> = {
  adapter: 'adapter',
  batteryOut: 'battery',
  screen: 'screen',
  soc: 'soc',
  fans: 'fans',
  other: 'other',
  device: 'other',
  batteryIn: 'battery',
  loss: 'loss',
}

const SOURCE_KEYS: FlowKey[] = ['adapter', 'batteryOut']
const SINK_KEYS: FlowKey[] = ['screen', 'soc', 'fans', 'other', 'device', 'batteryIn', 'loss']

export function buildFlow(values: Record<FlowKey, number>): FlowModel {
  const pick = (keys: FlowKey[]) => keys
    .filter(k => values[k] >= FLOW_EPSILON)
    .map(k => ({ key: k, value: values[k], color: COLORS[k], estimate: k === 'fans' }))
  const sources = pick(SOURCE_KEYS)
  const sinks = pick(SINK_KEYS)
  const total = Math.max(
    sources.reduce((s, n) => s + n.value, 0),
    sinks.reduce((s, n) => s + n.value, 0),
  )
  return { sources, sinks, total }
}

/** Formats watts the way every Powerflow view shows them. */
export function watts(v: number, digits = 1): string {
  return (Number.isFinite(v) ? v : 0).toFixed(digits)
}
