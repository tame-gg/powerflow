import type { MaybeRefOrGetter, Ref } from 'vue'
import { ref, toValue, watch } from 'vue'

// Eases a record of numbers toward its latest value so readings glide instead
// of jumping each tick. With `enabled` false (or reduced motion) it snaps.
export function useTweened<T extends Record<string, number>>(
  source: MaybeRefOrGetter<T>,
  enabled: MaybeRefOrGetter<boolean> = true,
  duration = 600,
): Ref<T> {
  const out = ref({ ...toValue(source) }) as Ref<T>
  const reduced = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let frame = 0

  watch(() => toValue(source), (to) => {
    cancelAnimationFrame(frame)
    if (!toValue(enabled) || reduced) {
      out.value = { ...to }
      return
    }
    const from = { ...out.value }
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const e = 1 - (1 - t) ** 3
      const next = {} as Record<string, number>
      for (const k in to)
        next[k] = (from[k] ?? to[k]) + (to[k] - (from[k] ?? to[k])) * e
      out.value = next as T
      if (t < 1)
        frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }, { deep: true })

  return out
}
