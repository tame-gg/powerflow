import type { ComposerTranslation } from 'vue-i18n'

/** IORegistry reports 65535 minutes while it is still estimating. */
export function isKnownDuration(secs: number | undefined): secs is number {
  return typeof secs === 'number' && secs > 0 && secs < 48 * 3600
}

/** "1 h 22 min", "45 min" */
export function duration(secs: number, t: ComposerTranslation): string {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  if (h > 0)
    return m > 0 ? `${h} ${t('time.h')} ${m} ${t('time.min')}` : `${h} ${t('time.h')}`
  return `${Math.max(1, m)} ${t('time.min')}`
}

/** Wall-clock time `secs` from now, "14:32" */
export function clockIn(secs: number): string {
  const d = new Date(Date.now() + secs * 1000)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
