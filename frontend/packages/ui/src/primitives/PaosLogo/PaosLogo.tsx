import { useId } from 'react';
import { useTheme } from 'styled-components';

/**
 * The PAOS butterfly: four wings, one for each life area. Same paths and shades as the phone
 * (`mobile/src/core/brand/ButterflyMark.tsx`): change both together. Upper wings take the theme's
 * `iconAccent`, lower wings the theme ink.
 */
export const WING_UPPER = 'M2 2C6 -22 20 -40 38 -39C48 -38 48 -24 41 -13C34 -2 18 5 2 4Z';
export const WING_LOWER = 'M2 5C14 4 30 8 34 18C37 28 28 38 19 35C9 31 3 18 2 5Z';
export const WING_VEINS = 'M4 1C12 -14 24 -27 38 -31M5 2C16 -7 28 -14 42 -18M5 7C14 11 22 18 25 29';
export const BUTTERFLY_BODY = 'M0 -12V26';
export const BUTTERFLY_FEELERS = 'M0 -13C-2 -22 -7 -28 -13 -30M0 -13C2 -22 7 -28 13 -30';

export type ButterflyColors = { upper: string; lower: string; body: string };

function mix(a: string, b: string, t: number): string {
  const ch = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const pb = ch(b);
  return `#${ch(a).map((v, i) => Math.round(v + (pb[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
const lighten = (c: string, t: number) => mix(c, '#ffffff', t);

/** Two-stop gradient for each wing; the right side sits a touch darker than the left. */
export function wingShades(c: ButterflyColors) {
  return {
    left: { upper: [lighten(c.upper, 0.45), c.upper], lower: [lighten(c.lower, 0.4), c.lower] },
    right: { upper: [lighten(c.upper, 0.18), mix(c.upper, '#000000', 0.14)], lower: [lighten(c.lower, 0.6), lighten(c.lower, 0.22)] },
  } as const;
}

export function ButterflyMark({ size = 32, colors, className }: { size?: number; colors?: ButterflyColors; className?: string }) {
  const theme = useTheme();
  const id = useId();
  const c = colors ?? { upper: theme.color.iconAccent, lower: theme.color.primaryText, body: theme.color.foreground };
  const shades = wingShades(c);
  const small = size < 40; // fine veins only blur at header size
  return (
    <svg width={size} height={size} viewBox="-48 -50 96 96" aria-hidden="true" focusable="false" className={className}>
      <defs>
        {(['left', 'right'] as const).flatMap((side) =>
          (['upper', 'lower'] as const).map((wing) => (
            <linearGradient key={side + wing} id={`${id}${side}${wing}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={shades[side][wing][0]} />
              <stop offset="1" stopColor={shades[side][wing][1]} />
            </linearGradient>
          )),
        )}
      </defs>
      {(['left', 'right'] as const).map((side) => (
        <g key={side} transform={side === 'left' ? 'scale(-1 1)' : undefined}>
          <path d={WING_UPPER} fill={`url(#${id}${side}upper)`} />
          <path d={WING_LOWER} fill={`url(#${id}${side}lower)`} />
          {!small && <path d={WING_VEINS} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1.3} strokeLinecap="round" />}
          <circle cx={35} cy={-26} r={3.2} fill="#ffffff" opacity={0.9} />
          <circle cx={23} cy={25} r={2.3} fill="#ffffff" opacity={0.85} />
        </g>
      ))}
      <path d={BUTTERFLY_BODY} stroke={c.body} strokeWidth={small ? 5 : 4} strokeLinecap="round" />
      <path d={BUTTERFLY_FEELERS} fill="none" stroke={c.body} strokeWidth={small ? 2.6 : 1.7} strokeLinecap="round" />
    </svg>
  );
}

/** The mark with an accessible name, for brand lockups. */
export function PaosLogo({ size = 36, colors, className }: { size?: number; colors?: ButterflyColors; className?: string }) {
  return (
    <span role="img" aria-label="PAOS" className={className} style={{ display: 'inline-flex', flexShrink: 0 }}>
      <ButterflyMark size={size} colors={colors} />
    </span>
  );
}
