/**
 * PAOS theme entry point.
 *
 * This file used to be a second, competing token layer: it overrode the design
 * system's shadows, radii, font families and entire colour set at runtime, so
 * `packages/ui/src/theme/tokens.ts` shipped values that never rendered. As of
 * 2026-07-21 the DS tokens are authoritative and this file does exactly one
 * job — pick a palette and a mode, then hand them to `buildTheme`.
 *
 * Everything else it used to carry is gone:
 *   - the `hud` layer (13 tokens, 12 CSS vars, zero consumers)
 *   - `sharedRadii`, which collapsed lg/xl/2xl to a single 10px
 *   - `sharedFontFamily.mono`, which resolved to a proportional font
 *   - `flatShadowLight/Dark`, whose `ring` was a hardcoded blue in every palette
 */
import { buildTheme, type Theme } from '@ledgr/ui';
import { getPalette, chartFor, TEXT_SIZES, type PaletteColors, type TextSize } from './palettes';

/**
 * Domain identity colours — the single source of truth.
 *
 * Deliberately CONSTANT across palettes: a domain is an identity, like
 * success/destructive, not a decorative accent. Only light/dark varies.
 *
 * `business` and `content` are retained even though those areas were removed
 * on 2026-07-21, because historical records still carry those domain keys —
 * see ACTIVE_DOMAINS vs RETIRED_DOMAINS in `config/domains.ts`. A legacy row
 * must still render with a colour rather than falling through to undefined.
 *
 * Note the deliberate collision: `finance` IS the brand gold, which is also
 * the accent. Anywhere a Finance node sits on accent chrome it needs weight or
 * brightness to separate it, not a different hue.
 *
 * FULL-COLOUR pass (2026-08-06): pushed past the previous values — LIGHT takes
 * the deeper, more saturated step of each ramp (a domain colour is frequently
 * rendered as TEXT on a card, and #0EA5E9 sat at 2.6:1 there, which read as
 * washed rather than bold); DARK takes the brighter end, since on a near-black
 * card brightness is what boldness means. See the soft-vs-bold note in
 * `palettes.ts` — do not mute these.
 *
 * `finance` is the ONE value held constant in both modes: it is the brand gold
 * and the accent collision documented above, so it does not move with the rest.
 * It is consequently the palest of the light set — give Finance text weight
 * rather than re-tinting it.
 */
export type DomainKey =
  | 'finance' | 'health' | 'career' | 'vault' | 'general'
  | 'business' | 'content';

const domainLight: Record<DomainKey, string> = {
  finance: '#b07a14',
  health: '#2f6b47',
  career: '#2c5f8f',
  vault: '#1c6b6b',
  general: '#4a5a50',
  business: '#c4553b',
  content: '#6e2f63',
};

const domainDark: Record<DomainKey, string> = {
  finance: '#e9b858',
  health: '#8fd19e',
  career: '#8fc3e8',
  vault: '#7fcfcf',
  general: '#b9c8bd',
  business: '#f08a73',
  content: '#d6a3cc',
};

export interface CtTheme extends Theme {
  domain: Record<DomainKey, string>;
  /**
   * Domain colours for an always-dark surface, regardless of the active mode.
   * Only the login/marketing page needs these — the app sidebar follows the
   * mode as of 2026-08-01, so in-app chrome uses `domain`, not this.
   */
  chromeDomain: Record<DomainKey, string>;
  /** Categorical chart series, in rank order (phone `chartFor`). */
  chart: readonly string[];
}

/** Text size scales the type tokens only, as on the phone; spacing and layout stay. */
function scaleType<T>(value: T, k: number): T {
  if (typeof value === 'string') return value.replace(/^(\d+(\.\d+)?)px$/, (_, n) => `${Math.round(Number(n) * k)}px`) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, scaleType(v, k)])) as T;
  return value;
}

/** Build the full theme object for a given palette id, light/dark mode and text size. */
export function getTheme(paletteId: string, mode: 'light' | 'dark', textSize: TextSize = 'default'): CtTheme {
  const palette = getPalette(paletteId);
  const color: PaletteColors = mode === 'dark' ? palette.dark : palette.light;
  const k = TEXT_SIZES.find((t) => t.value === textSize)?.scale ?? 1;
  const theme = buildTheme({ name: `${palette.id}-${mode}`, mode, color });
  return {
    ...theme,
    typography: k === 1 ? theme.typography : scaleType(theme.typography, k),
    domain: mode === 'dark' ? domainDark : domainLight,
    chromeDomain: domainDark,
    chart: chartFor(palette.id, mode),
  };
}

/** Back-compat named export (default "Forest" palette). */
export const ctLightTheme: CtTheme = getTheme('teal', 'light');
