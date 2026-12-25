/** Blend two hex colours; `ratio` is the share of `to` (phone `theme.mix`). */
export function mix(from: string, to: string, ratio: number): string {
  const parse = (h: string) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(h.trim())
    const n = m ? parseInt(m[1]!, 16) : 0
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const a = parse(from)
  const b = parse(to)
  return `#${a.map((v, i) => Math.round(v + (b[i]! - v) * ratio).toString(16).padStart(2, '0')).join('')}`
}
