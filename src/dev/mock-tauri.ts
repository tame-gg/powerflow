// Browser preview for `pnpm dev` outside Tauri.
//
// The Tauri runtime injects window.__TAURI_INTERNALS__ before any page script
// runs, so inside the real app this file does nothing. In a plain browser it
// stands in for the IPC layer: commands return sample data, events are routed
// in-page, and a ticker emits power readings so every view can be designed
// against live-looking data. Production builds drop the body entirely
// (import.meta.env.DEV is false).
//
// Query params: ?battery (run on battery), ?empty (no history),
// ?remote (attach a sample iPhone).

/* eslint-disable no-console */

type Handler = (event: { event: string, id: number, payload: unknown }) => void

if (import.meta.env.DEV && !(window as any).__TAURI_INTERNALS__) {
  const params = new URLSearchParams(location.search)
  const onBattery = params.has('battery')
  const label = location.pathname.includes('popover')
    ? 'popover'
    : location.pathname.includes('settings') ? 'settings' : 'main'

  const callbacks = new Map<number, (v: unknown) => void>()
  const listeners = new Map<number, { event: string, cb: number }>()
  let nextId = 1

  function dispatch(event: string, payload: unknown) {
    for (const [id, l] of listeners) {
      if (l.event === event)
        callbacks.get(l.cb)?.({ event, id, payload })
    }
  }

  const now = () => Math.floor(Date.now() / 1000)

  function sample(t: number, remote = false) {
    const wobble = (p: number, a: number) => Math.sin(t / p) * a
    const screen = remote ? 0 : 3.2 + wobble(7, 0.6)
    const soc = remote ? 0 : 6.5 + wobble(3, 3.2) + Math.max(0, wobble(11, 4))
    const other = remote ? 0 : 4.1 + wobble(5, 0.8)
    const fanPower = remote ? 0 : fans(t).reduce((s, f) => s + f.power, 0)
    const systemLoad = remote ? 1.9 + wobble(4, 0.5) : screen + soc + other + fanPower
    const charging = remote || !onBattery
    const systemIn = charging ? (remote ? 9.6 + wobble(9, 1) : 52 + wobble(13, 4)) : 0
    const loss = charging ? systemIn * 0.07 : 0
    return {
      systemIn,
      systemLoad,
      batteryPower: charging ? systemIn - systemLoad : -systemLoad,
      adapterPower: systemIn + loss,
      efficiencyLoss: loss,
      brightnessPower: screen,
      heatpipePower: soc,
      fanPower,
      batteryLevel: remote ? 54 : 82,
      absoluteBatteryLevel: remote ? 53.2 : 81.4,
      temperature: remote ? 29.8 : 31.6 + wobble(20, 0.4),
      adapterWatts: charging ? (remote ? 20 : 96) : 0,
      adapterVoltage: charging ? (remote ? 9 : 20) : 0,
      adapterAmperage: charging ? (remote ? 2.22 : 4.7) : 0,
      isLocal: !remote,
      isCharging: charging,
      timeRemain: { secs: charging ? 4920 : 15120, nanos: 0 },
      lastUpdate: now(),
      adapterName: charging ? (remote ? '20W USB-C Power Adapter' : '96W USB-C Power Adapter') : null,
      cycleCount: remote ? 318 : 412,
      currentCapacity: remote ? 1702 : 3612,
      maxCapacity: remote ? 3021 : 4382,
      designCapacity: remote ? 3349 : 4790,
    }
  }

  // Two fans spinning up and down; power follows the cube of speed.
  function fans(t: number) {
    return [5779, 6241].map((max, i) => {
      const rpm = Math.max(1200, max * (0.55 + 0.4 * Math.sin(t / 17 + i)))
      return { rpm, minRpm: 1200, maxRpm: max, power: (rpm / max) ** 3 }
    })
  }

  function rails(d: ReturnType<typeof sample>) {
    const r = [
      ['PSTR', d.systemLoad],
      ['PDTR', d.systemIn],
      ['PPBR', Math.abs(d.batteryPower)],
      ['PHPC', d.heatpipePower],
      ['PDBR', d.brightnessPower],
      ['PZC0', d.heatpipePower * 0.8],
      ['PSVC', d.heatpipePower * 0.7],
      ['PMVC', 3.9],
      ['P5SR', 2.2],
      ['PPSC', 1.1],
      ['PPMC', 1.2],
      ['PR0b', 0.23],
      ['PP3b', 0.22],
      ['PRab', 0.17],
      ['PU2R', 0.06],
      ['PU1R', 0.03],
      ['PP9b', 0.03],
      ['PR8b', 0.06],
    ] as const
    return r.filter(([, w]) => w > 0.005).map(([key, watts]) => ({ key, watts })).sort((a, b) => b.watts - a.watts)
  }

  const history = params.has('empty')
    ? []
    : [
        { id: 4, fromLevel: 23, endLevel: 82, chargingTime: 3900, timestamp: now() - 5400, name: 'MacBook Pro', udid: 'local', isRemote: 0, adapterName: '96W USB-C Power Adapter' },
        { id: 3, fromLevel: 41, endLevel: 100, chargingTime: 5100, timestamp: now() - 86400, name: 'iPhone', udid: 'phone', isRemote: 1, adapterName: '20W USB-C Power Adapter' },
        { id: 2, fromLevel: 12, endLevel: 64, chargingTime: 2700, timestamp: now() - 86400 * 2, name: 'MacBook Pro', udid: 'local', isRemote: 0, adapterName: '67W USB-C Power Adapter' },
        { id: 1, fromLevel: 58, endLevel: 95, chargingTime: 2280, timestamp: now() - 86400 * 4, name: 'MacBook Pro', udid: 'local', isRemote: 0, adapterName: '96W USB-C Power Adapter' },
      ]

  function detail(id: number) {
    const h = history.find(h => h.id === id)!
    const steps = 48
    const curve = Array.from({ length: steps }, (_, i) => {
      const f = i / (steps - 1)
      const s = sample(i * 3, !!h.isRemote)
      const taper = f > 0.7 ? 1 - (f - 0.7) * 2.2 : 1
      const systemIn = s.systemIn * taper
      return {
        ...s,
        systemIn,
        adapterPower: systemIn * 1.07,
        batteryPower: systemIn - s.systemLoad,
        absoluteBatteryLevel: h.fromLevel + (h.endLevel - h.fromLevel) * (1 - (1 - f) ** 1.6),
        lastUpdate: h.timestamp + f * h.chargingTime,
      }
    })
    const avg = { ...curve[10] }
    const peak = { ...curve[4], adapterPower: Math.max(...curve.map(c => c.adapterPower)), temperature: 35.2 }
    return { avg, peak, curve, raw: [] }
  }

  const prefs: Record<string, unknown> = {}

  function invoke(cmd: string, args: any): unknown {
    switch (cmd) {
      case 'plugin:event|listen': {
        const id = nextId++
        listeners.set(id, { event: args.event, cb: args.handler })
        return id
      }
      case 'plugin:event|unlisten':
        listeners.delete(args.eventId)
        return null
      case 'plugin:event|emit':
      case 'plugin:event|emit_to':
        setTimeout(() => dispatch(args.event, args.payload))
        return null
      case 'get_mac_name':
        return 'MacBook Pro'
      case 'get_device_name':
        return ['iPhone', ['USB']]
      case 'get_all_charging_history':
        return history
      case 'get_detail_by_id':
        return detail(args.id)
      case 'delete_history_by_id': {
        const i = history.findIndex(h => h.id === args.id)
        if (i >= 0)
          history.splice(i, 1)
        return 1
      }
      case 'is_main_window_hidden':
        return false
      case 'plugin:pinia|load':
        return prefs[args?.id] ?? {}
      case 'plugin:pinia|patch':
        prefs[args?.id] = { ...(prefs[args?.id] as object), ...args?.state }
        return null
      default:
        if (!cmd.startsWith('plugin:pinia') && !cmd.startsWith('plugin:log'))
          console.info('[mock-tauri] unhandled', cmd, args)
        return null
    }
  }

  ;(window as any).__TAURI_INTERNALS__ = {
    metadata: {
      currentWindow: { label },
      currentWebview: { windowLabel: label, label },
    },
    transformCallback(cb: Handler | ((v: unknown) => void), _once?: boolean) {
      const id = nextId++
      callbacks.set(id, cb as (v: unknown) => void)
      return id
    },
    invoke: async (cmd: string, args: unknown) => invoke(cmd, args),
    convertFileSrc: (p: string) => p,
  }

  let t = 0
  const tick = () => {
    t += 1
    const data = sample(t)
    dispatch('power-tick-event', { data, fans: fans(t), rails: rails(data) })
    if (params.has('remote'))
      dispatch('device-power-tick-event', { udid: 'phone', data: sample(t, true) })
  }
  setTimeout(() => {
    if (params.has('remote'))
      dispatch('device-event', { udid: 'phone', name: 'iPhone', interface: 'USB', action: 'Attached' })
    // Pre-fill a minute of samples so charts have shape on first paint.
    for (let i = 0; i < 60; i++) tick()
    setInterval(tick, 1500)
  }, 300)

  console.info('[mock-tauri] browser preview mode', { label, onBattery })
}

export {}
