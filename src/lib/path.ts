// Monotone cubic interpolation (Fritsch–Carlson). Unlike Catmull-Rom it never
// overshoots between samples, so stacked bands can't cross into each other.
// Works for points running left-to-right or right-to-left.
export type Pt = [number, number]

function tangents(pts: Pt[]): number[] {
  const n = pts.length
  const d: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0]
    d.push(dx === 0 ? 0 : (pts[i + 1][1] - pts[i][1]) / dx)
  }
  const m = [d[0]]
  for (let i = 1; i < n - 1; i++)
    m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2)
  m.push(d[n - 2])
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return m
}

/** Curve segments only (no leading M), so it can continue an existing path. */
export function curveTo(pts: Pt[]): string {
  if (pts.length < 2)
    return ''
  const m = tangents(pts)
  let s = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const dx = (x1 - x0) / 3
    s += `C${(x0 + dx).toFixed(1)},${(y0 + m[i] * dx).toFixed(1)} ${(x1 - dx).toFixed(1)},${(y1 - m[i + 1] * dx).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`
  }
  return s
}

export function line(pts: Pt[]): string {
  if (!pts.length)
    return ''
  return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}${curveTo(pts)}`
}

/** A closed band between an upper and a lower edge sharing the same x values. */
export function band(upper: Pt[], lower: Pt[]): string {
  if (upper.length < 2)
    return ''
  const back = [...lower].reverse()
  return `${line(upper)}L${back[0][0].toFixed(1)},${back[0][1].toFixed(1)}${curveTo(back)}Z`
}

/** Rounds an axis maximum up to a round step that halves cleanly. */
export function niceMax(v: number): number {
  if (!(v > 0))
    return 1
  const p = 10 ** Math.floor(Math.log10(v))
  const r = v / p
  const step = [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].find(s => r <= s) ?? 10
  return step * p
}
