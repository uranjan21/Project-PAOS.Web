// Small worklet maths for the illustrations. Periods are in seconds and must divide 60 (see stage.tsx).

/** -1..1 and back, once every `period` seconds. */
export function wave(s: number, period: number, phase = 0): number {
  'worklet';
  return Math.sin((s / period + phase) * Math.PI * 2);
}

/** 0..1 through a repeating cycle of `period` seconds. */
export function cycle(s: number, period: number, phase = 0): number {
  'worklet';
  const c = (s / period + phase) % 1;
  return c < 0 ? c + 1 : c;
}

/** How far `v` is between `a` and `b`, clamped to 0..1. */
export function span(v: number, a: number, b: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (v - a) / (b - a)));
}

/** Starts fast, settles gently. */
export function easeOut(p: number): number {
  'worklet';
  return 1 - Math.pow(1 - p, 3);
}

/** Goes a little past the end and comes back: things that pop into place. */
export function pop(p: number): number {
  'worklet';
  const c = 1.9;
  return p <= 0 ? 0 : 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
}

/** A drop that lands and bounces twice. */
export function bounce(p: number): number {
  'worklet';
  if (p < 0.5) return 4 * p * p;
  if (p < 0.8) return 1 - 0.14 * (1 - Math.pow((p - 0.65) / 0.15, 2));
  return 1 - 0.04 * (1 - Math.pow((p - 0.9) / 0.1, 2));
}

/** Fades in at the start of a cycle and out at the end; 1 in between. */
export function fadeEnds(p: number, edge = 0.12): number {
  'worklet';
  return Math.min(span(p, 0, edge), 1 - span(p, 1 - edge, 1));
}
