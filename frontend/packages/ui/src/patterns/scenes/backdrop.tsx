import { Circle, Ellipse, G, Path } from './svg';

import { mix } from './mix';
import { useTheme } from 'styled-components';

import { Part, useStage } from './stage';
import { cycle, easeOut, fadeEnds, pop, span, wave } from './timing';

// The leaf that drifts through the scenes.
const LEAF_BODY = 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z';
const LEAF_STEM = 'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12';

/** The scene's paints, all mixed from theme tokens: they follow the palette and light/dark. */
export function useScenePaint() {
  const t = useTheme();
  const dark = t.mode === 'dark';
  const c = t.color;
  return {
    far: mix(c.sage, c.background, dark ? 0.15 : 0.35),
    mid: mix(c.sage, c.sageText, dark ? 0.16 : 0.2),
    near: mix(c.sage, c.sageText, dark ? 0.28 : 0.38),
    tree: mix(c.sage, c.sageText, dark ? 0.45 : 0.62),
    ink: c.sageText,
    leaf: dark ? c.sageText : c.primaryDeep,
    sun: mix(c.goldSoft, c.primary, dark ? 0.55 : 0.5),
    glow: c.goldSoft,
    gold: c.primary,
    goldDeep: mix(c.primary, c.primaryForeground, 0.38),
    cloud: mix(c.card, c.sage, dark ? 0.7 : 0.25),
    paper: dark ? mix(c.card, c.sageText, 0.12) : c.card,
    line: mix(c.sage, c.sageText, 0.3),
    warm: c.destructive,
  };
}
export type ScenePaint = ReturnType<typeof useScenePaint>;

/** A sun that rises, breathes and slowly turns its rays. */
export function Sun({ x, y, r = 14, paint }: { x: number; y: number; r?: number; paint: ScenePaint }) {
  const R = r * 2.6;
  const box = [x - R, y - R, R * 2, R * 2] as const;
  const rise = (i: number) => {
    'worklet';
    return (1 - easeOut(span(i, 0, 0.8))) * 70;
  };
  return (
    <>
      <Part box={box} move={(s, i) => { 'worklet'; return { y: rise(i), scale: 1 + 0.08 * wave(s, 6) }; }}>
        <Circle cx={x} cy={y} r={R * 0.95} fill={paint.glow} opacity={0.35} />
        <Circle cx={x} cy={y} r={R * 0.72} fill={paint.glow} opacity={0.5} />
      </Part>
      <Part box={box} move={(s, i) => { 'worklet'; return { y: rise(i), rotate: s * 6, scale: pop(span(i, 0.35, 1)) }; }}>
        {Array.from({ length: 10 }, (_, n) => {
          const a = (n / 10) * Math.PI * 2;
          const long = n % 2 ? 1.62 : 1.85;
          return <Path key={n} d={`M${x + Math.cos(a) * r * 1.38} ${y + Math.sin(a) * r * 1.38} L${x + Math.cos(a) * r * long} ${y + Math.sin(a) * r * long}`} stroke={paint.sun} strokeWidth={2.4} strokeLinecap="round" />;
        })}
      </Part>
      <Part box={box} move={(_s, i) => { 'worklet'; return { y: rise(i) }; }}>
        <Circle cx={x} cy={y} r={r} fill={paint.sun} />
      </Part>
    </>
  );
}

/** A cloud that forms on the left, crosses the sky and thins out on the right. Never leaves the scene. */
export function Cloud({ y, size = 1, period = 60, phase = 0, paint, opacity = 1 }: { y: number; size?: number; period?: number; phase?: number; paint: ScenePaint; opacity?: number }) {
  const w = 72 * size;
  return (
    <Part box={[0, y, w, 30 * size]} move={(s, i) => { 'worklet'; const p = cycle(s, period, phase); return { x: p * (360 - w), y: wave(s, 6, phase) * 1.5, opacity: i * opacity * fadeEnds(p) }; }}>
      <G transform={`translate(0 ${y}) scale(${size})`}>
        <Ellipse cx={36} cy={21} rx={34} ry={8} fill={paint.cloud} />
        <Circle cx={27} cy={15} r={11} fill={paint.cloud} />
        <Circle cx={44} cy={13} r={9} fill={paint.cloud} />
      </G>
    </Part>
  );
}

/** A small bird that flaps, glides and flaps again as it crosses. */
export function Bird({ y, period = 20, phase = 0, size = 1, paint }: { y: number; period?: number; phase?: number; size?: number; paint: ScenePaint }) {
  return (
    <Part
      box={[0, y, 18 * size, 12 * size]}
      move={(s, i) => {
        'worklet';
        const p = cycle(s, period, phase);
        const flap = wave(s, 0.5) * span(wave(s, 5, phase), -0.2, 0.3);
        return { x: p * 336, y: wave(s, 5, phase) * 6, scaleY: 0.75 + 0.45 * flap, opacity: 0.6 * i * fadeEnds(p) };
      }}>
      <Path d={`M${1 * size} ${y + 4 * size} Q${5 * size} ${y + 0.5 * size} ${9 * size} ${y + 7 * size} Q${13 * size} ${y + 0.5 * size} ${17 * size} ${y + 4 * size}`} stroke={paint.ink} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </Part>
  );
}

/** One layer of ground that grows into place from its foot. `order` 0 is the furthest. */
export function Hill({ d, fill, order }: { d: string; fill: string; order: number }) {
  const { wide } = useStage();
  const box = wide ? ([-140, 20, 640, 140] as const) : ([0, 20, 360, 140] as const);
  return (
    <Part box={box} origin={[180, 156]} move={(_s, i) => { 'worklet'; const p = easeOut(span(i, order * 0.1, 0.55 + order * 0.1)); return { scaleY: 0.2 + 0.8 * p, scaleX: wide ? 1 : 0.7 + 0.3 * p, opacity: p }; }}>
      <Path d={d} fill={fill} stroke={fill} strokeWidth={3} strokeLinejoin="round" />
    </Part>
  );
}

/** The three layers of ground: an island with soft ends on a page, hills edge to edge when wide. */
const ISLAND = [
  'M30 148 C58 110 96 94 140 105 C186 117 232 88 278 102 C312 113 326 130 336 148 Z',
  'M14 150 C52 123 120 127 190 122 C258 118 310 125 346 150 Z',
  'M8 149 C60 137 130 146 200 141 C262 137 318 140 352 149 C300 158 60 158 8 149 Z',
] as const;
const RANGE = [
  'M-140 162 V96 C-90 84 -50 112 0 104 C50 78 100 80 154 102 C204 121 254 86 360 100 C410 108 450 90 500 98 V162 Z',
  'M-140 162 V126 C-90 118 -40 134 0 128 C70 108 130 128 200 121 C260 115 310 128 360 117 C410 110 450 124 500 118 V162 Z',
  'M-140 162 V142 C-90 138 -40 148 0 145 C80 134 140 149 210 142 C270 136 320 147 360 141 C410 137 450 146 500 142 V162 Z',
] as const;
export function Ground({ layer, paint }: { layer: 'far' | 'mid' | 'near'; paint: ScenePaint }) {
  const { wide } = useStage();
  const order = layer === 'far' ? 0 : layer === 'mid' ? 1 : 2;
  return <Hill d={(wide ? RANGE : ISLAND)[order]} fill={paint[layer]} order={order} />;
}

/** A fir that pops up and sways in the wind. `x`,`y` is the foot of the trunk. */
export function Tree({ x, y, size = 1, phase = 0, paint }: { x: number; y: number; size?: number; phase?: number; paint: ScenePaint }) {
  const h = 38 * size;
  const w = 26 * size;
  return (
    <Part
      box={[x - w / 2, y - h, w, h]}
      origin={[x, y]}
      move={(s, i) => {
        'worklet';
        return { rotate: wave(s, 4, phase) * 3 + wave(s, 1.5, phase) * 0.8, scale: pop(span(i, 0.45 + phase * 0.3, 0.8 + phase * 0.2)) };
      }}>
      <G transform={`translate(${x} ${y}) scale(${size})`}>
        <Path d="M0 0 V-8" stroke={paint.tree} strokeWidth={3} strokeLinecap="round" />
        <Path d="M0 -24 L11 -6 H-11 Z M0 -36 L8.5 -17 H-8.5 Z" fill={paint.tree} stroke={paint.tree} strokeWidth={2} strokeLinejoin="round" />
      </G>
    </Part>
  );
}

/** The PAOS leaf, blown across the scene. */
export function DriftingLeaf({ x, period = 12, phase = 0, paint }: { x: number; period?: number; phase?: number; paint: ScenePaint }) {
  return (
    <Part
      box={[x, 0, 15, 15]}
      move={(s) => {
        'worklet';
        const p = cycle(s, period, phase);
        return { x: p * 130 + wave(s, 3, phase) * 12, y: 16 + p * 118, rotate: wave(s, 3, phase + 0.2) * 45 + p * 160, opacity: fadeEnds(p) };
      }}>
      <G transform={`translate(${x} 0) scale(0.62)`}>
        <Path d={LEAF_BODY} fill={paint.gold} />
        <Path d={LEAF_STEM} fill="none" stroke={paint.goldDeep} strokeWidth={1.8} strokeLinecap="round" />
      </G>
    </Part>
  );
}

/** A four-point glint that grows, turns and goes, over and over. */
export function Glint({ x, y, size = 1, period = 3, phase = 0, color }: { x: number; y: number; size?: number; period?: number; phase?: number; color: string }) {
  const r = 7 * size;
  return (
    <Part box={[x - r, y - r, r * 2, r * 2]} move={(s, i) => { 'worklet'; const p = cycle(s, period, phase); const up = Math.sin(p * Math.PI); return { scale: up * i, rotate: p * 90 }; }}>
      <Path d={`M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`} fill={color} />
    </Part>
  );
}
