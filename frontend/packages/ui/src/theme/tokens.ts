/**
 * Design tokens — PAOS phone parity (2026-12-20).
 *
 * The web UI mirrors the phone app (`mobile/src/theme/tokens.ts`): Inter, cream /
 * forest-green / gold, radii xs6 sm8 md12 lg16 xl20 full, hairline cards, NO glass and
 * NO card shadows (only overlays — sheets, menus — get a soft drop). Token NAMES are the
 * ones pages already use; their VALUES are the phone's. See docs/UI-KIT.md.
 */

/* ── Typography ──────────────────────────────────────────────────────────
 *
 * Named roles, not raw sizes. The old scale was ignored by 88% of the app
 * (55 token usages against 453 hardcoded `font-size:Npx` across 23 distinct
 * values), and its most common size — 11px — was not even in the scale.
 *
 * DENSITY, 2026-08-01: body baseline moves 16px -> 13px. This reverses the
 * 2026-07-21 change (which had moved 13–14px -> 16px to stop the UI reading as
 * an admin panel). The reversal is deliberate and user-confirmed: the sizes
 * below are lifted from the PAOS Redesign design canvas, which is now
 * the visual target. See `frontend/docs/DC_REDESIGN_IMPLEMENTATION_PLAN.md` §1
 * decision 1. The role NAMES are unchanged, so call sites follow automatically
 * — do not reintroduce raw px to get the old size back.
 *
 * There is no `mono` family: the old one was `"DM Sans", monospace`, a
 * proportional font wearing a mono name. Use `numeric` below for figure
 * alignment instead.
 * ------------------------------------------------------------------- */

export const typography = {
  fontFamily: {
    sans: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    /** Phone default: titles and figures use the same family as text (titleFont 'same'). */
    display: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    /** Italic serif — tip cards only, as on the phone. */
    accent: "'Fraunces', Georgia, serif",
  },

  /** Tabular figures for any aligned number. Replaces the removed mono face. */
  numeric: "font-variant-numeric: tabular-nums; font-feature-settings: 'tnum' 1;",

  /**
   * Text roles: [font-size, line-height, letter-spacing, weight].
   * Consume via the `textRole` helper in `mixins.ts` so all four land together.
   */
  role: {
    'display-xl': { size: '38px', line: '42px', tracking: '-0.02em', weight: 600 },
    'display-l':  { size: '30px', line: '34px', tracking: '-0.02em', weight: 600 },
    'display-m':  { size: '24px', line: '28px', tracking: '-0.015em', weight: 600 },
    /** Page greeting. */
    'title-l':    { size: '20px', line: '26px', tracking: '-0.01em', weight: 600 },
    'title-m':    { size: '18px', line: '24px', tracking: '-0.01em', weight: 600 },
    /** Header title, section titles. */
    'title-s':    { size: '15px', line: '20px', tracking: '-0.005em', weight: 600 },
    /** Card title, emphasised body. */
    'body-l':     { size: '14px', line: '20px', tracking: '0', weight: 600 },
    /** THE body default — rows, cells, prose. */
    'body-m':     { size: '13px', line: '19px', tracking: '0', weight: 400 },
    'body-s':     { size: '12px', line: '17px', tracking: '0', weight: 400 },
    'label':      { size: '11px', line: '15px', tracking: '0.01em', weight: 500 },
    /** Eyebrows — always uppercase. */
    'micro':      { size: '10px', line: '13px', tracking: '0.08em', weight: 600 },
  },

  /** Phone scale (xs10 sm11 base12 md13 lg15 xl16 2xl18; figures 3xl14 4xl14 5xl16 on phone; larger here for desktop heroes). */
  fontSize: {
    xs: '10px',
    sm: '11px',
    base: '13px',
    md: '14px',
    lg: '15px',
    xl: '18px',
    '2xl': '20px',
    '3xl': '24px',
    '4xl': '30px',
    '5xl': '38px',
  },
  fontWeight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.15,
    snug: 1.3,
    normal: 1.5,
    relaxed: 1.7,
  },
  letterSpacing: {
    tighter: '-0.03em',
    tight: '-0.015em',
    normal: '0',
    wide: '0.04em',
    wider: '0.08em',
  },
} as const;

/* ── Space (4pt grid) ────────────────────────────────────────────────────
 * Component-internal spacing. App-level structural spacing lives on the 12pt
 * scale in `packages/shared/src/theme/layout.ts` — never conflate the two.
 * ------------------------------------------------------------------- */

export const spacing = {
  0: '0',
  /*
   * Half-steps. Added 2026-07-21 after auditing actual usage: 2px, 6px, 10px
   * and 14px account for 245 declarations across the app, overwhelmingly icon
   * gaps and tight insets inside controls. Rounding them onto the whole steps
   * would have changed density everywhere for no design reason, so the grid
   * gains the half-steps it was already being used at.
   */
  0.5: '2px',
  1: '4px',
  1.5: '6px',
  2: '8px',
  2.5: '10px',
  3: '12px',
  3.5: '14px',
  4: '16px',
  4.5: '18px',
  5: '20px',
  6: '24px',
  7: '28px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
  20: '80px',
  24: '96px',
} as const;

/* ── Radii ───────────────────────────────────────────────────────────────
 * Phone radii: xs 6 (bars, tags), sm 8 (small tiles), md 12 (buttons, inputs),
 * lg 16 (cards, quick tiles), xl 20 (hero cards, sheets), full/pill (chips, pills,
 * round buttons, dots). The earlier "minimal corners" scale is retired.
 * ------------------------------------------------------------------- */

export const radii = {
  none: '0',
  xs: '6px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  /** Pills, chips, count bubbles. */
  pill: '9999px',
  full: '9999px',
} as const;

/* ── Elevation ───────────────────────────────────────────────────────────
 * Six steps, replacing the old flat set. Each is a composite: ambient + key
 * shadow, plus (dark mode only) a 1px top hairline, because on a near-black
 * ground a drop shadow alone is invisible. That hairline is the single
 * documented exception to the no-white-shadows rule.
 * ------------------------------------------------------------------- */

/* Phone: cards are flat with a hairline. Only overlays (menus, sheets, dialogs) lift. */
export const elevationLight = {
  0: 'none',
  1: 'none',
  2: 'none',
  3: '0 8px 24px rgba(16,24,20,0.12)',
  4: '0 16px 40px rgba(16,24,20,0.16)',
  5: '0 16px 40px rgba(16,24,20,0.20)',
} as const;

export const elevationDark = {
  0: 'none',
  1: 'none',
  2: 'none',
  3: '0 8px 24px rgba(0,0,0,0.40)',
  4: '0 16px 40px rgba(0,0,0,0.50)',
  5: '0 16px 40px rgba(0,0,0,0.55)',
} as const;

/* ── Borders ─────────────────────────────────────────────────────────── */

export const border = {
  hairline: '1px',
  normal: '1px',
  thick: '2px',
  focus: '2px',
} as const;

/* ── Motion ──────────────────────────────────────────────────────────────
 * Springs are framer-motion transition configs. Consume them through the
 * `useMotion()` hook in `@ct/shared/hooks/useMotion`, never directly —
 * the hook is what honours `prefers-reduced-motion`. The global CSS rule in
 * GlobalStyles cannot reach JS-driven animation.
 * ------------------------------------------------------------------- */

export const motion = {
  duration: {
    instant: '0ms',
    fast: '120ms',
    normal: '200ms',
    slow: '320ms',
    slower: '480ms',
  },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    enter: 'cubic-bezier(0, 0, 0.2, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
    emphasis: 'cubic-bezier(0.2, 0, 0, 1.4)',
    /** Long, soft settle — for large surfaces entering. */
    expressive: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  spring: {
    snappy: { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 },
    smooth: { type: 'spring', stiffness: 260, damping: 30, mass: 1 },
    gentle: { type: 'spring', stiffness: 180, damping: 26, mass: 1 },
  },
  /** Delay between siblings in a staggered entrance. */
  stagger: 0.04,
} as const;

/* ── Z-index ─────────────────────────────────────────────────────────── */

export const zIndex = {
  hide: -1,
  base: 0,
  raised: 10,
  dropdown: 100,
  sticky: 200,
  drawer: 900,
  overlay: 1000,
  modal: 1100,
  popover: 1200,
  toast: 1300,
  tooltip: 1400,
} as const;

/* ── Breakpoints (mobile-first) ──────────────────────────────────────────
 * The audit found 24 distinct ad-hoc breakpoint values across 140 media
 * queries, with only 9% using a token — and an off-by-one at exactly 768px
 * where the bottom nav hid while the content area still reserved its height.
 * These five are the only permitted values.
 * ------------------------------------------------------------------- */

export const breakpoint = {
  xs: '480px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
} as const;

/** `@media ${media.md} { ... }` — the only correct way to write a query. */
export const media = {
  xs: `(min-width: ${breakpoint.xs})`,
  sm: `(min-width: ${breakpoint.sm})`,
  md: `(min-width: ${breakpoint.md})`,
  lg: `(min-width: ${breakpoint.lg})`,
  xl: `(min-width: ${breakpoint.xl})`,
  /** Below a breakpoint. Uses 0.02px to avoid the exact-boundary double-match. */
  belowXs: `(max-width: ${parseInt(breakpoint.xs) - 0.02}px)`,
  belowSm: `(max-width: ${parseInt(breakpoint.sm) - 0.02}px)`,
  belowMd: `(max-width: ${parseInt(breakpoint.md) - 0.02}px)`,
  belowLg: `(max-width: ${parseInt(breakpoint.lg) - 0.02}px)`,
  touch: '(hover: none) and (pointer: coarse)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
} as const;

/* ── Blur (retired) ──────────────────────────────────────────────────── */

/** Glass is gone (phone has none); kept as 'none' so old backdrop-filter lines are no-ops. */
export const blur = {
  thin: 'none',
  regular: 'none',
  thick: 'none',
} as const;

export const tokens = {
  typography,
  spacing,
  radii,
  elevationLight,
  elevationDark,
  border,
  motion,
  zIndex,
  breakpoint,
  media,
  blur,
} as const;

export type Tokens = typeof tokens;
export type TextRole = keyof typeof typography.role;
export type ElevationLevel = keyof typeof elevationLight;
