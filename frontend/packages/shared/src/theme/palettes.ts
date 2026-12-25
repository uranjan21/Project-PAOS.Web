/**
 * The four colour themes, ported from the phone: `mobile/src/theme/tokens.ts` (palettes) and
 * `theme.ts` (`colorsFor`). Change them there first, then here. Light is warm cream, dark is
 * neutral charcoal tinted a few percent with the theme hue.
 */
export type PaletteId = 'teal' | 'ocean' | 'plum' | 'graphite'
export type Scheme = 'light' | 'dark'

export interface PaletteColors {
  background: string; foreground: string; card: string; cardForeground: string; popover: string; popoverForeground: string
  muted: string; mutedForeground: string; primary: string; primaryForeground: string; primaryHover: string
  accent: string; accentForeground: string; destructive: string; destructiveForeground: string
  success: string; successForeground: string; warning: string; warningForeground: string; info: string; infoForeground: string
  border: string; input: string; ring: string; overlay: string; subtle: string; primaryText: string; accentText: string; warningText: string
  /** The small detail on icons, the logo's upper wings and the navigation marker. */
  iconAccent: string
  sage: string; sageText: string; goldSoft: string; chartTrack: string; skeleton: string
  primaryDeep: string; heroEnd: string; heroForeground: string; heroMuted: string; sheet: string; tabBar: string
}

export interface Palette { id: PaletteId; label: string; swatch: [string, string, string]; light: PaletteColors; dark: PaletteColors }

interface Source { id: PaletteId; label: string; hue: string; detail: Record<Scheme, string>; hero: Record<Scheme, [string, string]> }

const SOURCES: Source[] = [
  { id: 'teal', label: 'Forest', hue: '#2f6b47', detail: { light: '#dc9d2c', dark: '#e6ac3f' }, hero: { light: ['#154638', '#0f3a2d'], dark: ['#1d5544', '#143f32'] } },
  { id: 'ocean', label: 'Ocean', hue: '#1f5a86', detail: { light: '#e07a55', dark: '#f0946f' }, hero: { light: ['#163a57', '#0f2b42'], dark: ['#21506f', '#173c55'] } },
  { id: 'plum', label: 'Plum', hue: '#6e2f63', detail: { light: '#d8688a', dark: '#f08fab' }, hero: { light: ['#4f2047', '#3c1736'], dark: ['#62295a', '#4a1f44'] } },
  { id: 'graphite', label: 'Graphite', hue: '#3d4540', detail: { light: '#b9774a', dark: '#d9976a' }, hero: { light: ['#2a2f2c', '#1c201e'], dark: ['#353b37', '#262b28'] } },
]

/** Blend two #rrggbb colours; t = share of `b`. */
export function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return `#${pa.map((v, i) => Math.round(v + (pb[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`
}

const WHITE = '#ffffff'
const BLACK = '#000000'
const GOLD = '#e6ac3f'
const ON_GOLD = '#2c2108'

const cream = {
  background: '#f1ebe0', card: '#fbf7ef', muted: '#ebe3d4', subtle: '#e8dfcf', border: '#e4d9c6', input: '#d8cbb4',
  success: '#2f6b47', warning: '#d98b3a', warningText: '#7d560e', destructive: '#a94028', overlay: 'rgba(20, 24, 22, 0.42)', goldSoft: '#f5e2b4',
}
const charcoal = {
  background: '#0e1013', foreground: '#eceff1', card: '#171a1f', muted: '#1e2228', mutedForeground: '#9aa3ad', subtle: '#23282f',
  border: '#2a3037', input: '#39414b', tabBar: '#13161a', success: '#7fd1a0', warning: '#e9a24a', warningText: '#f0c36b',
  destructive: '#f08a73', overlay: 'rgba(0, 0, 0, 0.62)', goldSoft: '#3a321c',
}

function colorsFor(p: Source, scheme: Scheme): PaletteColors {
  const [primaryDeep, heroEnd] = p.hero[scheme]
  const shared = {
    primary: GOLD, primaryForeground: ON_GOLD, accent: GOLD, accentForeground: ON_GOLD, iconAccent: p.detail[scheme],
    primaryDeep, heroEnd, heroForeground: WHITE, heroMuted: 'rgba(255,255,255,0.7)', warningForeground: ON_GOLD,
  }
  if (scheme === 'light') {
    const foreground = mix(p.hero.light[1], BLACK, 0.1)
    const sage = mix(cream.card, p.hue, 0.12)
    return {
      ...cream, ...shared, foreground, cardForeground: foreground, popover: cream.card, popoverForeground: foreground,
      /* Darker than the phone's 0.48, which is only 3:1 on cream; this clears 4.5:1. */
      mutedForeground: mix(foreground, cream.background, 0.3), primaryHover: mix(GOLD, BLACK, 0.09),
      destructiveForeground: WHITE, successForeground: WHITE, info: '#2c5f8f', infoForeground: WHITE,
      tabBar: cream.card, sheet: cream.card, primaryText: p.hue, accentText: '#7d560e', ring: primaryDeep,
      sage, sageText: p.hue, chartTrack: mix(sage, p.hue, 0.18), skeleton: mix(cream.muted, p.hue, 0.04),
    }
  }
  const hue = mix(p.hue, WHITE, 0.45)
  const tint = (c: string, amount: number) => mix(c, p.hue, amount)
  const card = tint(charcoal.card, 0.06)
  return {
    ...charcoal, ...shared, background: tint(charcoal.background, 0.04), card, cardForeground: charcoal.foreground,
    popover: card, popoverForeground: charcoal.foreground, muted: tint(charcoal.muted, 0.07), subtle: tint(charcoal.subtle, 0.07),
    border: tint(charcoal.border, 0.08), tabBar: tint(charcoal.tabBar, 0.05), sheet: card, primaryText: hue, accentText: '#e9b858', ring: hue,
    primaryHover: mix(GOLD, WHITE, 0.12), destructiveForeground: '#2b0f08', successForeground: '#0e1013', info: '#8fc3e8', infoForeground: '#0d2238',
    sage: mix(charcoal.card, p.hue, 0.25), sageText: mix('#f2f5f4', hue, 0.45), chartTrack: mix(charcoal.card, p.hue, 0.35), skeleton: tint(charcoal.muted, 0.1),
  }
}

export const PALETTES: Palette[] = SOURCES.map((p) => ({
  id: p.id, label: p.label, swatch: ['#f1ebe0', p.hero.light[0], p.detail.light],
  light: colorsFor(p, 'light'), dark: colorsFor(p, 'dark'),
}))

/** Chart series in rank order, as on the phone (`chartFor`). */
export function chartFor(paletteId: string, scheme: Scheme): readonly string[] {
  const { hue } = SOURCES.find((s) => s.id === paletteId) ?? SOURCES[0]!
  if (scheme === 'light') return [hue, GOLD, mix(hue, WHITE, 0.45), cream.warning, mix(hue, BLACK, 0.3), cream.destructive, mix(GOLD, WHITE, 0.45), mix(hue, GOLD, 0.5)]
  const light = mix(hue, WHITE, 0.45)
  return [light, GOLD, mix(hue, WHITE, 0.72), charcoal.warning, mix(hue, WHITE, 0.2), charcoal.destructive, mix(GOLD, BLACK, 0.3), mix(light, GOLD, 0.5)]
}

export const DEFAULT_PALETTE_ID: PaletteId = 'teal'

/** Old stored ids (indigo, rose, …) fall back to Forest, as on the phone. */
export function getPalette(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0]!
}

export type TextSize = 'small' | 'default' | 'large' | 'xlarge'
export const TEXT_SIZES: { value: TextSize; label: string; scale: number }[] = [
  { value: 'small', label: 'Small', scale: 0.92 },
  { value: 'default', label: 'Default', scale: 1 },
  { value: 'large', label: 'Large', scale: 1.12 },
  { value: 'xlarge', label: 'Extra large', scale: 1.25 },
]
