/**
 * Semantic theme — tokens -> what components read. PAOS phone parity (2026-12-20):
 * flat cream/green surfaces, hairlines, no glass, no card shadows. The legacy groups
 * (`glass`, `surface`, `chrome`, `gradient`, `appBackground`) are kept so existing pages
 * compile, but every value is now a flat phone colour.
 */
import {
  typography, spacing, radii, border, motion, zIndex, breakpoint, media, blur,
  elevationLight, elevationDark,
} from './tokens';

export interface SemanticColor {
  /* Surfaces */
  background:            string;
  foreground:            string;
  card:                  string;
  cardForeground:        string;
  popover:               string;
  popoverForeground:     string;
  muted:                 string;
  mutedForeground:       string;

  /* Brand */
  primary:               string;
  primaryForeground:     string;
  primaryHover:          string;
  accent:                string;
  accentForeground:      string;

  /* States */
  destructive:           string;
  destructiveForeground: string;
  success:               string;
  successForeground:     string;
  warning:               string;
  warningForeground:     string;
  info:                  string;
  infoForeground:        string;

  /* Phone additions (2026-12-20) — see docs/UI-KIT.md */
  /** Hairlines inside cards, empty bar tracks, tab underline rail. */
  subtle:                string;
  /** Primary hue as TEXT/icons on background/card (deep green light, gold dark). */
  primaryText:           string;
  /** Gold-ish text (warnings, accents) readable on cream. */
  accentText:            string;
  warningText:           string;
  /** Pale sage panel: segmented tracks, chart bars, positive pills, secondary buttons. */
  sage:                  string;
  /** Text/icons on `sage`. */
  sageText:              string;
  /** The small detail on icons, the logo's upper wings and the navigation marker. */
  iconAccent:            string;
  /** Pale gold panel: warning pills. */
  goldSoft:              string;
  /** Hero card: solid deep colour (gradient start) + gradient end. */
  primaryDeep:           string;
  heroEnd:               string;
  heroForeground:        string;
  heroMuted:             string;
  /** Opaque surface for sheets and modals. */
  sheet:                 string;
  /** Floating tab bar / mobile chrome. */
  tabBar:                string;

  /* Lines + focus */
  border:                string;
  input:                 string;
  ring:                  string;
  overlay:               string;
}

/** "#CA8A04" -> "202, 138, 4". Falls back to the brand gold on a bad value. */
export function rgbChannels(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '202, 138, 4';
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

const flat = (c: string) => `linear-gradient(${c}, ${c})`;

/**
 * Blend two hex colours. `mix('#2D2622', '#F3EFEA', 0.08)` = 8% of the second.
 * Used to derive the redesign's lifted card-gradient stop and the sidebar's
 * darkened bottom stop from the palette, rather than hardcoding taupe hexes.
 */
function mix(from: string, to: string, ratio: number): string {
  const parse = (h: string) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
    const n = m ? parseInt(m[1], 16) : 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(from);
  const [r2, g2, b2] = parse(to);
  const c = (x: number, y: number) =>
    Math.round(x + (y - x) * ratio).toString(16).padStart(2, '0');
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

/**
 * The palette's colours plus the ones the builder derives from them. Palettes
 * declare `SemanticColor`; components read this.
 */
export interface DerivedColor extends SemanticColor {
  /**
   * Border under hover/focus. Derived rather than authored: every palette's
   * hover border in the design canvas is its base border pulled ~12% toward
   * the foreground, so there is nothing for a palette to get wrong.
   */
  borderHover: string;
}

export interface Theme {
  name: string;
  mode: 'light' | 'dark';
  color: DerivedColor;

  typography: typeof typography;
  spacing: typeof spacing;
  radii: typeof radii;
  /** Alias for `radii` — convenience shorthand. */
  radius: typeof radii;
  border: typeof border;
  motion: typeof motion;
  zIndex: typeof zIndex;
  breakpoint: typeof breakpoint;
  media: typeof media;
  blur: typeof blur;

  /** Six-step depth scale. Dark adds a top hairline; light does not. */
  elevation: Record<0 | 1 | 2 | 3 | 4 | 5, string>;

  /**
   * Legacy alias so the ~79 existing `theme.shadow.*` call sites keep
   * compiling while they migrate to `theme.elevation`. The `clay*` keys are
   * historical names from the retired claymorphic system and map to flat
   * depths — they do NOT reintroduce clay.
   */
  shadow: {
    none: string; xs: string; sm: string; md: string; lg: string; xl: string;
    ring: string; clay: string; clayActive: string; claySunken: string;
  };

  /** Expressive gradients, all derived from the active accent/palette. */
  gradient: {
    /** The single primary action per view. Never two on one screen. */
    accent: string;
    /** Ambient page backdrops. Chrome only — never behind dense data. */
    meshA: string;
    meshB: string;
    /** Faint top sheen on a raised surface. */
    surface: string;
    /** Fade-to-transparent rule for section dividers. */
    hairline: string;
    /** Hero card fill (phone: deep green gradient). */
    hero: string;
  };

  /** Translucent layers: Dialog, Sheet, Popover, CommandPalette, TopBar. */
  glass: {
    thin: string; regular: string; thick: string;
    background: string; border: string;

    /* ── Added 2026-08-01 for the redesign's glass chrome ── */
    /** `backdrop-filter` value including saturation — for overlay chrome. */
    filter: string;
    /** Stronger line for a raised/open glass control. */
    borderStrong: string;
    /**
     * 1px top inner highlight. DARK MODE ONLY — `'none'` in light, because a
     * white inset on a light surface is banned (feedback-no-white-shadows).
     */
    hi: string;
    /** Translucent control fill sitting on glass (search field, icon buttons). */
    ctl: string;
    ctlHover: string;
    /** Header / sidebar sheet: a vertical two-stop translucent gradient. */
    shell: string;
    /** Floating panel (notification tray, user menu) — more opaque than `shell`. */
    panel: string;
    /** Drop shadow for a floating glass panel. */
    shadow: string;
  };

  /**
   * The redesign's card treatment: a translucent 150° gradient over a blur,
   * not a flat `color.card` fill. Distinct from `elevation`, which stays the
   * scale for opaque surfaces.
   */
  surface: {
    card: string;
    border: string;
    filter: string;
    shadow: string;
  };

  /**
   * Sidebar + header chrome. Mode-FOLLOWING as of 2026-08-01 — the sidebar was
   * previously always dark regardless of mode (a `{bg,border,fg}` object built
   * in ctTheme.ts with zero call sites). The redesign gives light mode a light
   * sidebar, so chrome now tracks the active mode and lives here.
   */
  chrome: {
    bg: string;
    border: string;
    borderStrong: string;
    fg: string;
    fgMuted: string;
    hoverBg: string;
    ctl: string;
    ctlHover: string;
    /** Top inner highlight. Dark mode only — `'none'` in light. */
    hi: string;
    /** Outer edge shadow separating the sidebar from the content area. */
    edge: string;
    filter: string;
  };

  /** Accent treatments used by badges, avatars and the logo mark. */
  accent: {
    /** 135° gradient, accent -> a darker accent. */
    gradient: string;
    /** Small coloured glow under an accent-filled chip. */
    glow: string;
    /** Faint accent wash — active nav rows, soft badges. */
    soft: string;
    /** Accent ring for a focused control on glass. */
    ring: string;
  };

  /**
   * Full-page backdrop: three ambient radial tints over `color.background`.
   * Chrome only — never render dense data directly on it.
   */
  appBackground: string;

  /** Categorical series colours for charts, in draw order. */
  chart: readonly string[];

  focusRing: string;
}

export interface BuildThemeInput {
  name: string;
  mode: 'light' | 'dark';
  color: SemanticColor;
}

export function buildTheme({ name, mode, color }: BuildThemeInput): Theme {
  const dark = mode === 'dark';
  const elevation = dark ? elevationDark : elevationLight;
  const focusRing = `0 0 0 2px ${color.ring}`;

  return {
    name,
    mode,
    color: { ...color, borderHover: mix(color.border, color.foreground, 0.12) },

    typography,
    spacing,
    radii,
    radius: radii,
    border,
    motion,
    zIndex,
    breakpoint,
    media,
    blur,

    elevation,

    shadow: {
      none: elevation[0],
      xs: elevation[1],
      sm: elevation[1],
      md: elevation[2],
      lg: elevation[3],
      xl: elevation[4],
      // Now tracks the palette's own ring colour. It used to be a hardcoded
      // blue in every palette, which never matched the gold focus treatment.
      ring: focusRing,
      clay: elevation[2],
      clayActive: elevation[1],
      claySunken: elevation[1],
    },

    gradient: {
      /** The primary button's soft depth (phone `gradient.button`). */
      accent: `linear-gradient(180deg, ${mix(color.primary, '#ffffff', 0.14)} 0%, ${color.primary} 100%)`,
      meshA: 'none',
      meshB: 'none',
      surface: 'none',
      hairline: flat(color.border),
      /** Hero card fill (phone): lit top corner of the deep theme colour. */
      hero: `linear-gradient(160deg, ${mix(color.primaryDeep, '#ffffff', 0.09)} 0%, ${color.primaryDeep} 45%, ${color.heroEnd} 100%)`,
    },

    glass: {
      thin: 'none', regular: 'none', thick: 'none',
      background: color.sheet,
      border: color.border,
      filter: 'none',
      borderStrong: color.input,
      hi: 'none',
      ctl: color.card,
      ctlHover: color.muted,
      shell: color.background,
      panel: color.sheet,
      shadow: dark ? '0 16px 40px rgba(0,0,0,0.5)' : '0 16px 40px rgba(16,24,20,0.16)',
    },

    surface: {
      card: color.card,
      border: color.border,
      filter: 'none',
      shadow: 'none',
    },

    chrome: {
      bg: color.background,
      border: color.border,
      borderStrong: color.input,
      fg: color.foreground,
      fgMuted: color.mutedForeground,
      hoverBg: color.muted,
      ctl: color.card,
      ctlHover: color.muted,
      hi: 'none',
      edge: 'none',
      filter: 'none',
    },

    accent: {
      gradient: flat(color.accent),
      glow: 'none',
      soft: color.goldSoft,
      ring: color.accent,
    },

    appBackground: color.background,

    // One categorical ramp for every chart. Previously each chart file
    // declared its own COLORS array — three different ones existed, and the
    // DS's own useChartColors() hook had no consumers at all.
    chart: dark
      ? ['#8fd19e', '#e9b858', '#ef8a6a', '#b9d6b0', '#d6a3cc', '#8fc3e8']
      : ['#2f6b47', '#e6ac3f', '#e2805f', '#86b98f', '#6e2f63', '#2c5f8f'],

    focusRing,
  };
}
