import { Circle, G, Path, Rect } from './svg';

import { BUTTERFLY_BODY, BUTTERFLY_FEELERS, WING_LOWER, WING_UPPER, WING_VEINS, wingShades } from '../../primitives/PaosLogo/PaosLogo';
import { useTheme } from 'styled-components';

import { Bird, Cloud, Glint, Ground, Sun, Tree, type ScenePaint } from './backdrop';
import { DrawnPath, Part } from './stage';
import { cycle, easeOut, pop, span, wave } from './timing';

// Scenes for what happened rather than where you are: nothing matched, page missing, something
// broke, all done, opening.

/** A magnifier sweeping over a fan of papers. */
export function SearchScene({ paint }: { paint: ScenePaint }) {
  return (
    <>
      <Cloud y={14} phase={0.2} paint={paint} />
      <Ground layer="far" paint={paint} />
      <Ground layer="mid" paint={paint} />
      {[-1, 1, 0].map((n) => (
        <Part key={n} box={[140, 34, 80, 104]} origin={[180, 138]} move={(s, i) => { 'worklet'; return { rotate: n * 17 * easeOut(span(i, 0.4, 0.9)) + wave(s, 5, n * 0.2) * 1.5, y: (1 - pop(span(i, 0.1, 0.6))) * 90 }; }}>
          <Rect x={149} y={46} width={62} height={80} rx={8} fill={paint.paper} stroke={paint.line} strokeWidth={1.5} />
          <Path d="M160 64 H190 M160 78 H200 M160 92 H196 M160 106 H182" stroke={paint.line} strokeWidth={4} strokeLinecap="round" />
        </Part>
      ))}
      <Ground layer="near" paint={paint} />
      <Part box={[150, 40, 72, 72]} move={(s, i) => { 'worklet'; return { x: wave(s, 5) * 48, y: wave(s, 2.5) * 13, rotate: wave(s, 5, 0.25) * 10, scale: pop(span(i, 0.5, 1)) }; }}>
        <Path d="M196 86 L213 103" stroke={paint.goldDeep} strokeWidth={8} strokeLinecap="round" />
        <Circle cx={182} cy={72} r={20} fill={paint.paper} opacity={0.55} />
        <Circle cx={182} cy={72} r={20} fill="none" stroke={paint.gold} strokeWidth={5.5} />
        <Path d="M171 68 a12 12 0 0 1 9 -8" stroke={paint.paper} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Part>
      <Glint x={92} y={56} phase={0.1} color={paint.gold} />
      <Glint x={272} y={48} phase={0.55} color={paint.gold} />
    </>
  );
}

/** A signpost swinging in the mist, pointing both ways. */
export function LostScene({ paint }: { paint: ScenePaint }) {
  return (
    <>
      <Sun x={78} y={44} r={13} paint={paint} />
      <Bird y={26} phase={0.45} paint={paint} />
      <Ground layer="far" paint={paint} />
      <Tree x={300} y={110} size={0.7} phase={0.1} paint={paint} />
      <Ground layer="mid" paint={paint} />
      {/* the path that wanders off */}
      <Part box={[60, 96, 240, 60]}>
        <DrawnPath d="M66 152 C110 128 150 152 178 138 C214 120 168 112 224 106 C250 103 262 108 296 100" length={262} stroke={paint.paper} strokeWidth={4} opacity={0.7} drawn={(s) => { 'worklet'; const p = cycle(s, 10, 0.5); return easeOut(span(p, 0, 0.4)) + span(p, 0.9, 1); }} />
      </Part>
      <Part box={[172, 22, 16, 122]} origin={[180, 144]} move={(_s, i) => { 'worklet'; return { scaleY: pop(span(i, 0.2, 0.7)) }; }}>
        <Path d="M180 142 V30" stroke={paint.tree} strokeWidth={7} strokeLinecap="round" />
      </Part>
      <Part box={[166, 28, 84, 32]} origin={[180, 44]} move={(s, i) => { 'worklet'; return { rotate: wave(s, 3) * 5 + wave(s, 1.5, 0.3) * 2 - 3, scale: pop(span(i, 0.45, 0.85)) }; }}>
        <Path d="M172 32 H228 L242 44 L228 56 H172 Z" fill={paint.gold} stroke={paint.gold} strokeWidth={4} strokeLinejoin="round" />
        <Path d="M197 40 a5.500 5.500 0 1 1 7 5.500 c-1.500 0.600 -1.700 1.500 -1.700 3 M202.300 52.500 v0.200" stroke={paint.goldDeep} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Circle cx={180} cy={44} r={2.4} fill={paint.goldDeep} />
      </Part>
      <Part box={[108, 66, 84, 32]} origin={[180, 82]} move={(s, i) => { 'worklet'; return { rotate: wave(s, 4, 0.5) * 6 + 5, scale: pop(span(i, 0.6, 1)) }; }}>
        <Path d="M188 70 H132 L118 82 L132 94 H188 Z" fill={paint.paper} stroke={paint.line} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M138 82 H168" stroke={paint.line} strokeWidth={4} strokeLinecap="round" />
        <Circle cx={180} cy={82} r={2.4} fill={paint.tree} />
      </Part>
      <Ground layer="near" paint={paint} />
      {/* mist rolling past in front */}
      <Cloud y={92} size={1.5} period={20} phase={0.15} paint={paint} opacity={0.75} />
      <Cloud y={112} size={1.2} period={15} phase={0.65} paint={paint} opacity={0.65} />
    </>
  );
}

/** A plug that keeps trying to reach its socket: sparks, then it slips back. */
export function ErrorScene({ paint }: { paint: ScenePaint }) {
  // 0 = apart, 1 = touching.
  const reach = (s: number) => {
    'worklet';
    const p = cycle(s, 4);
    return easeOut(span(p, 0.3, 0.55)) - pop(span(p, 0.62, 0.8));
  };
  const spark = (s: number) => {
    'worklet';
    const p = cycle(s, 4);
    return p > 0.54 && p < 0.8 ? 1 - span(p, 0.58, 0.8) : 0;
  };
  return (
    <>
      <Ground layer="far" paint={paint} />
      <Ground layer="mid" paint={paint} />
      <Part box={[20, 40, 150, 110]} move={(s, i) => { 'worklet'; return { x: reach(s) * 13 - (1 - easeOut(i)) * 60, y: wave(s, 4) * 2, rotate: wave(s, 4, 0.3) * 1.5, opacity: i }; }}>
        <Path d="M34 146 C36 104 48 76 92 76" stroke={paint.ink} strokeWidth={6} strokeLinecap="round" fill="none" />
        <Path d="M92 62 H124 a14 14 0 0 1 0 28 H92 a6 6 0 0 1 -6 -6 V68 a6 6 0 0 1 6 -6 Z" fill={paint.gold} />
        <Path d="M138 70 H152 M138 82 H152" stroke={paint.ink} strokeWidth={5} strokeLinecap="round" />
      </Part>
      <Part box={[180, 40, 160, 110]} move={(s, i) => { 'worklet'; return { x: reach(s) * -9 + (1 - easeOut(i)) * 60, y: wave(s, 4, 0.5) * 2, rotate: wave(s, 4) * 1.5, opacity: i }; }}>
        <Path d="M270 76 C312 76 322 104 326 146" stroke={paint.ink} strokeWidth={6} strokeLinecap="round" fill="none" />
        <Rect x={196} y={54} width={74} height={44} rx={13} fill={paint.tree} />
        <Path d="M205 70 H218 M205 82 H218" stroke={paint.paper} strokeWidth={6} strokeLinecap="round" />
        <Circle cx={248} cy={76} r={5} fill={paint.warm} />
      </Part>
      {[-64, -28, 0, 28, 64].map((a) => (
        <Part key={a} box={[164, 20, 24, 36]} origin={[176, 76]} move={(s) => { 'worklet'; const k = spark(s); return { rotate: a, y: 0, opacity: k, scale: 1.25 - k * 0.35 }; }}>
          <Path d="M176 50 V34" stroke={paint.gold} strokeWidth={4.5} strokeLinecap="round" />
        </Part>
      ))}
      <Ground layer="near" paint={paint} />
      <Glint x={120} y={34} phase={0.3} color={paint.gold} />
      <Glint x={250} y={32} size={0.7} phase={0.8} color={paint.gold} />
    </>
  );
}

/** A tick that draws itself in a burst of confetti. */
export function DoneScene({ paint }: { paint: ScenePaint }) {
  const colours = [paint.gold, paint.warm, paint.tree, paint.sun];
  return (
    <>
      <Ground layer="far" paint={paint} />
      <Ground layer="mid" paint={paint} />
      <Tree x={40} y={132} size={0.9} phase={0} paint={paint} />
      <Tree x={322} y={132} size={0.9} phase={0.4} paint={paint} />
      <Ground layer="near" paint={paint} />
      {Array.from({ length: 16 }, (_, n) => {
        const a = (n / 16) * Math.PI * 2 + 0.2;
        const far = 62 + (n % 3) * 22;
        const colour = colours[n % colours.length]!;
        return (
          <Part
            key={n}
            box={[174, 64, 12, 12]}
            move={(s) => {
              'worklet';
              const p = cycle(s, 4, 0.96);
              const out = easeOut(span(p, 0.05, 0.4));
              const fall = span(p, 0.2, 0.75);
              return { x: Math.cos(a) * far * out * 1.45, y: Math.sin(a) * far * out * 0.56 + fall * fall * 34, rotate: p * 720 + n * 40, scaleX: Math.cos(p * 20 + n), opacity: span(p, 0.05, 0.1) * (1 - span(p, 0.55, 0.75)) };
            }}>
            <Rect x={176} y={67} width={8} height={5.500} rx={1.5} fill={colour} />
          </Part>
        );
      })}
      <Part box={[130, 20, 100, 100]} move={(s) => { 'worklet'; const p = span(cycle(s, 4, 0.96), 0.04, 0.35); return { scale: 0.6 + easeOut(p) * 0.45, opacity: (1 - p) * 0.8 }; }}>
        <Circle cx={180} cy={70} r={46} fill="none" stroke={paint.gold} strokeWidth={3} />
      </Part>
      <Part box={[142, 32, 76, 76]} move={(s, i) => { 'worklet'; const p = cycle(s, 4, 0.96); return { scale: pop(span(i, 0.1, 0.6)) * (1 + 0.09 * Math.sin(span(p, 0.02, 0.2) * Math.PI)), y: wave(s, 4) * 2 }; }}>
        <Circle cx={180} cy={70} r={34} fill={paint.tree} />
        <Circle cx={180} cy={70} r={27} fill="none" stroke={paint.paper} strokeWidth={1.5} opacity={0.4} />
        <DrawnPath d="M165 71 L176 82 L197 59" length={48} stroke={paint.paper} strokeWidth={6} drawn={(_s, i) => { 'worklet'; return easeOut(span(i, 0.5, 0.95)); }} />
      </Part>
    </>
  );
}

/** The PAOS butterfly beating its wings in front of the sun: the loading screen (it flies above its own hills). */
export function OpeningScene({ paint }: { paint: ScenePaint }) {
  const t = useTheme();
  const wings = wingShades({ upper: t.color.iconAccent, lower: t.color.primaryText, body: t.color.foreground });
  return (
    <>
      <Sun x={180} y={80} r={28} paint={paint} />
      <Cloud y={26} phase={0.28} paint={paint} />
      <Cloud y={104} size={0.75} period={30} phase={0.7} paint={paint} opacity={0.85} />
      <Bird y={34} period={12} phase={0.4} paint={paint} />
      <Bird y={46} period={12} phase={0.34} size={0.75} paint={paint} />
      {/* Two half-butterflies beating about the body, then the body over the joint. */}
      {([-1, 1] as const).map((side) => (
        <Part key={side} box={[side < 0 ? 126 : 180, 28, 54, 104]} origin={[180, 80]} move={(s, i) => { 'worklet'; return { scale: pop(span(i, 0.1, 0.7)), scaleX: 0.72 + 0.28 * Math.cos(cycle(s, 1.5) * Math.PI * 2), y: wave(s, 3) * 5 }; }}>
          <G transform={`translate(180 80) scale(${side * 1.1} 1.1)`}>
            <Path d={WING_UPPER} fill={wings[side < 0 ? 'left' : 'right'].upper[1]} />
            <Path d={WING_LOWER} fill={wings[side < 0 ? 'left' : 'right'].lower[1]} />
            <Path d={WING_VEINS} fill="none" stroke={paint.paper} strokeWidth={1.3} strokeLinecap="round" opacity={0.6} />
          </G>
        </Part>
      ))}
      <Part box={[160, 40, 40, 74]} origin={[180, 80]} move={(s, i) => { 'worklet'; return { scale: pop(span(i, 0.1, 0.7)), y: wave(s, 3) * 5 }; }}>
        <G transform="translate(180 80) scale(1.1)">
          <Path d={BUTTERFLY_BODY} stroke={t.color.foreground} strokeWidth={4} strokeLinecap="round" />
          <Path d={BUTTERFLY_FEELERS} fill="none" stroke={t.color.foreground} strokeWidth={1.7} strokeLinecap="round" />
        </G>
      </Part>
      <Glint x={112} y={62} phase={0} color={paint.gold} />
      <Glint x={250} y={58} size={0.8} phase={0.5} color={paint.gold} />
      <Glint x={238} y={118} size={0.6} phase={0.25} color={paint.gold} />
    </>
  );
}
