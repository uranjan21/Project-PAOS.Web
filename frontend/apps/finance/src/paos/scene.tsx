/**
 * Web port of the phone's `Scene` (mobile/src/ui/Scene.tsx) and Home's header landscape.
 * Every colour is mixed from theme tokens so it follows palette + light/dark. Decoration only.
 */
import { useTheme } from 'styled-components'

export const SERIF = "'Fraunces', Georgia, serif"

/** Blend two hex colours (`ratio` = share of `to`). Same as the phone's `mix`. */
export function mix(from: string, to: string, ratio: number): string {
  const parse = (h: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()); const n = m ? parseInt(m[1], 16) : 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
  const [r1, g1, b1] = parse(from); const [r2, g2, b2] = parse(to)
  const c = (x: number, y: number) => Math.round(x + (y - x) * ratio).toString(16).padStart(2, '0')
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`
}

export { Scene, type SceneKind } from '@ledgr/ui'

/** Sun, hills and pines behind the greeting's right side. */
export function Landscape() {
  const t = useTheme(); const c = t.color
  const far = mix(c.sage, c.background, 0.3); const near = mix(c.sage, c.sageText, 0.4)
  return (
    <svg aria-hidden="true" viewBox="0 0 230 110" preserveAspectRatio="xMaxYMin meet" style={{ position: 'absolute', right: 0, top: 0, width: 'min(230px, 45%, max(0px, 100% - 230px))', height: 'auto', aspectRatio: '230 / 110', pointerEvents: 'none' }}>
      <circle cx={92} cy={42} r={20} fill={c.goldSoft} />
      <path d="M0 100 L52 58 L78 72 L112 44 L160 84 L230 70 L230 110 L0 110 Z" fill={far} />
      <path d="M120 110 L150 70 L176 92 L196 52 L230 80 L230 110 Z" fill={near} />
      {[150, 168, 188, 206, 222].map((x, i) => <path key={x} d={`M${x} ${66 - (i % 2) * 8} l9 24 h-18 Z M${x} ${78 - (i % 2) * 8} l11 26 h-22 Z`} fill={near} />)}
    </svg>
  )
}
