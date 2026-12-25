import { Circle, Ellipse, G, Path, Rect } from './svg';

import { Bird, Cloud, DriftingLeaf, Glint, Ground, Hill, Sun, Tree, type ScenePaint } from './backdrop';
import { DrawnPath, Part } from './stage';
import { bounce, cycle, easeOut, pop, span, wave } from './timing';

// One scene per area. The middle (about x 150–210) is kept clear for the page's own icon badge.

export function Meadow({ paint, sun = true }: { paint: ScenePaint; sun?: boolean }) {
  return (
    <>
      {sun && <Sun x={286} y={44} r={15} paint={paint} />}
      <Cloud y={18} phase={0.24} paint={paint} />
      <Cloud y={46} size={0.7} period={30} phase={0.62} paint={paint} opacity={0.8} />
      <Bird y={34} phase={0.4} paint={paint} />
      <Bird y={48} phase={0.34} size={0.75} paint={paint} />
      <Ground layer="far" paint={paint} />
      <Tree x={262} y={106} size={0.6} phase={0.3} paint={paint} />
      <Ground layer="mid" paint={paint} />
      <Tree x={44} y={132} phase={0} paint={paint} />
      <Tree x={68} y={130} size={0.75} phase={0.2} paint={paint} />
      <Tree x={318} y={132} size={0.95} phase={0.45} paint={paint} />
      <Ground layer="near" paint={paint} />
      <DriftingLeaf x={90} phase={0.3} paint={paint} />
      <DriftingLeaf x={190} period={15} phase={0.75} paint={paint} />
    </>
  );
}

const RUPEE = 'M-5 -7 H5 M-5 -3 H5 M-5 -7 H-2 a4 4 0 0 1 0 8 H-5 L3 8';

export function Finance({ paint }: { paint: ScenePaint }) {
  return (
    <>
      <Cloud y={14} phase={0.55} paint={paint} />
      <Cloud y={40} size={0.65} period={30} phase={0.2} paint={paint} opacity={0.8} />
      <Ground layer="far" paint={paint} />
      <Ground layer="mid" paint={paint} />
      {/* bars that grow and breathe, with a line that keeps climbing over them */}
      {[18, 30, 25, 44, 56].map((h, n) => (
        <Part key={n} box={[244 + n * 17, 136 - h, 12, h]} origin={[250 + n * 17, 136]} move={(s, i) => { 'worklet'; return { scaleY: pop(span(i, 0.25 + n * 0.09, 0.62 + n * 0.09)) * (1 + 0.13 * wave(s, 4, n * 0.17)) }; }}>
          <Rect x={244 + n * 17} y={136 - h} width={12} height={h + 4} rx={4} fill={n === 4 ? paint.gold : paint.tree} />
        </Part>
      ))}
      <Part box={[238, 40, 100, 70]}>
        <DrawnPath d="M246 104 L267 90 L284 95 L302 74 L326 56" length={105} stroke={paint.ink} strokeWidth={2.5} drawn={(s) => { 'worklet'; const p = cycle(s, 6, 0.6); return easeOut(span(p, 0, 0.35)) + easeOut(span(p, 0.88, 1)); }} />
      </Part>
      {/* coins drop on to the stack one by one */}
      {[0, 1, 2, 3, 4].map((n) => (
        <Part
          key={n}
          box={[40, 112 - n * 8, 48, 26]}
          move={(s, i) => {
            'worklet';
            const p = cycle(s, 6, 0.85);
            const q = span(p, 0.04 + n * 0.11, 0.2 + n * 0.11);
            return { y: (bounce(q) - 1) * 74, opacity: Math.min(span(q, 0, 0.25), 1 - span(p, 0.95, 1)) * span(i, 0.2, 0.5) };
          }}>
          <Path d={`M45 ${122 - n * 8} v6 a19 6 0 0 0 38 0 v-6 Z`} fill={paint.goldDeep} />
          <Ellipse cx={64} cy={122 - n * 8} rx={19} ry={6} fill={paint.gold} />
          <Ellipse cx={64} cy={122 - n * 8} rx={12.5} ry={3.6} fill="none" stroke={paint.goldDeep} strokeWidth={1.2} opacity={0.6} />
        </Part>
      ))}
      <Ground layer="near" paint={paint} />
      {/* a rupee turning in the air */}
      <Part box={[98, 28, 36, 36]} move={(s, i) => { 'worklet'; const c = Math.cos(cycle(s, 4) * Math.PI * 2); return { y: wave(s, 3) * 5, scale: pop(span(i, 0.4, 0.9)), scaleX: Math.max(0.12, Math.abs(c)) }; }}>
        <Circle cx={116} cy={46} r={16} fill={paint.goldDeep} />
        <Circle cx={116} cy={45} r={15} fill={paint.gold} />
        <Path d={RUPEE} transform="translate(116 45)" stroke={paint.goldDeep} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Part>
      <Glint x={138} y={28} phase={0.1} color={paint.gold} />
      <Glint x={222} y={52} size={0.7} phase={0.6} color={paint.gold} />
    </>
  );
}

const HEART = 'M0 14 C-22 0 -16 -16 -7 -15 C-3 -14.500 -1 -12 0 -9 C1 -12 3 -14.500 7 -15 C16 -16 22 0 0 14 Z';

export function Health({ paint }: { paint: ScenePaint }) {
  // Two quick beats, then a rest.
  const beat = (s: number) => {
    'worklet';
    const p = cycle(s, 1.2);
    return Math.exp(-Math.pow((p - 0.12) / 0.06, 2)) + 0.6 * Math.exp(-Math.pow((p - 0.34) / 0.07, 2));
  };
  return (
    <>
      <Sun x={58} y={42} r={13} paint={paint} />
      <Cloud y={20} phase={0.42} paint={paint} />
      <Ground layer="far" paint={paint} />
      <Tree x={234} y={124} size={0.6} phase={0.2} paint={paint} />
      <Ground layer="mid" paint={paint} />
      {/* the heartbeat runs across the sky */}
      <Part box={[0, 30, 360, 100]}>
        <DrawnPath d="M16 88 H92 l7 -9 l7 9 h9 l7 -36 l11 58 l9 -30 l6 8 H226 l7 -9 l7 9 h6" length={400} stroke={paint.ink} strokeWidth={3} opacity={0.55} drawn={(s) => { 'worklet'; const p = cycle(s, 3, 0.62); return span(p, 0, 0.5) + span(p, 0.7, 1); }} />
      </Part>
      {[0, 0.5].map((phase) => (
        <Part key={phase} box={[256, 40, 80, 80]} move={(s, i) => { 'worklet'; const p = cycle(s, 2.4, phase); return { scale: 0.45 + p * 0.6, opacity: (1 - p) * 0.55 * i }; }}>
          <Circle cx={296} cy={80} r={37} fill="none" stroke={paint.warm} strokeWidth={2.5} />
        </Part>
      ))}
      <Part box={[266, 50, 60, 60]} move={(s, i) => { 'worklet'; return { scale: pop(span(i, 0.3, 0.8)) * (1 + 0.16 * beat(s)) }; }}>
        <Path d={HEART} transform="translate(296 82) scale(1.35)" fill={paint.warm} />
        <Path d="M-11 -8 C-13 -4 -12 0 -9 3" transform="translate(296 82) scale(1.35)" stroke={paint.paper} strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.7} />
      </Part>
      {/* a dumbbell rocking on the grass */}
      <Part box={[58, 100, 72, 46]} origin={[94, 140]} move={(s, i) => { 'worklet'; return { rotate: wave(s, 3) * 7, x: wave(s, 3) * 5, y: (1 - bounce(span(i, 0.3, 1))) * -90 }; }}>
        <Path d="M74 126 H114" stroke={paint.ink} strokeWidth={5} strokeLinecap="round" />
        <Rect x={68} y={112} width={9} height={28} rx={3.5} fill={paint.tree} />
        <Rect x={111} y={112} width={9} height={28} rx={3.5} fill={paint.tree} />
        <Rect x={61} y={117} width={7} height={18} rx={3} fill={paint.gold} />
        <Rect x={120} y={117} width={7} height={18} rx={3} fill={paint.gold} />
      </Part>
      <Ground layer="near" paint={paint} />
      <Bird y={26} phase={0.5} paint={paint} />
      <DriftingLeaf x={108} phase={0.55} paint={paint} />
    </>
  );
}

/** Where the climber is, `p` of the way up the ridge. */
function climb(p: number): { x: number; y: number } {
  'worklet';
  const xs = [190, 214, 236, 252, 268, 286];
  const ys = [130, 118, 104, 90, 68, 42];
  const at = Math.min(p, 0.9999) * (xs.length - 1);
  const n = Math.floor(at);
  const f = at - n;
  return { x: xs[n]! + (xs[n + 1]! - xs[n]!) * f, y: ys[n]! + (ys[n + 1]! - ys[n]!) * f };
}

export function Career({ paint }: { paint: ScenePaint }) {
  return (
    <>
      <Sun x={66} y={46} r={14} paint={paint} />
      <Cloud y={18} phase={0.3} paint={paint} />
      <Hill d="M26 150 L52 98 L88 120 L136 80 L190 120 L286 42 L326 112 L338 150 Z" fill={paint.far} order={0} />
      {/* snow on the high peak */}
      <Part box={[262, 38, 50, 28]} move={(_s, i) => { 'worklet'; return { y: (1 - easeOut(span(i, 0, 0.55))) * 40, opacity: span(i, 0.3, 0.6) }; }}>
        <Path d="M286 42 L306 60.500 L297 58 L290 64 L282 58 L268 55 Z" fill={paint.paper} opacity={0.85} />
      </Part>
      <Hill d="M14 150 L46 124 L84 140 L128 120 L176 140 L226 124 L300 140 L346 150 Z" fill={paint.mid} order={1} />
      {/* the way up draws itself, then someone climbs it */}
      <Part box={[180, 36, 112, 100]}>
        <DrawnPath d="M190 130 L214 118 L236 104 L252 90 L268 68 L286 42" length={135} stroke={paint.gold} strokeWidth={2.6} drawn={(s) => { 'worklet'; const p = cycle(s, 10, 0.62); return easeOut(span(p, 0, 0.2)) + span(p, 0.94, 1); }} />
      </Part>
      <Part box={[-8, -8, 16, 16]} move={(s, i) => { 'worklet'; const p = cycle(s, 10, 0.62); const at = climb(span(p, 0.18, 0.66)); const hop = Math.abs(wave(s, 1)) * 3.5 * (p > 0.18 && p < 0.66 ? 1 : 0); return { x: at.x, y: at.y - hop - 4, opacity: Math.min(span(p, 0.1, 0.16), 1 - span(p, 0.94, 0.98)) * i }; }}>
        <Circle cx={0} cy={0} r={6.5} fill={paint.paper} />
        <Circle cx={0} cy={0} r={4.5} fill={paint.warm} />
      </Part>
      {/* the flag, always flying */}
      <Part box={[283, 8, 6, 36]} move={(_s, i) => { 'worklet'; return { y: (1 - easeOut(span(i, 0, 0.55))) * 40, opacity: span(i, 0.3, 0.6) }; }}>
        <Path d="M286 42 V12" stroke={paint.ink} strokeWidth={2.4} strokeLinecap="round" />
      </Part>
      <Part box={[286, 8, 34, 22]} origin={[286, 19]} move={(s, i) => { 'worklet'; return { scaleX: (0.92 + 0.12 * wave(s, 1.2)) * pop(span(i, 0.5, 0.9)), rotate: wave(s, 1.2, 0.2) * 5, scaleY: 1 + 0.07 * wave(s, 0.6) }; }}>
        <Path d="M286 11 C294 7 300 16 314 11 L309 18.500 L314 26 C300 30 294 21 286 26 Z" fill={paint.gold} />
      </Part>
      <Glint x={262} y={26} phase={0} color={paint.gold} />
      <Glint x={326} y={36} size={0.8} phase={0.35} color={paint.gold} />
      <Glint x={302} y={56} size={0.6} phase={0.7} color={paint.gold} />
      <Bird y={62} phase={0.15} paint={paint} />
      <Tree x={48} y={140} size={0.8} phase={0.1} paint={paint} />
      <Tree x={110} y={138} size={0.65} phase={0.35} paint={paint} />
      <Ground layer="near" paint={paint} />
    </>
  );
}

export function Planner({ paint }: { paint: ScenePaint }) {
  const rows = [76, 93, 110];
  return (
    <>
      <Cloud y={12} phase={0.48} paint={paint} />
      <Cloud y={38} size={0.7} period={30} phase={0.05} paint={paint} opacity={0.8} />
      <Ground layer="far" paint={paint} />
      <Ground layer="mid" paint={paint} />
      {/* a checklist that ticks itself off */}
      <Part box={[30, 40, 92, 100]} move={(s, i) => { 'worklet'; return { y: wave(s, 4) * 3 + (1 - pop(span(i, 0.15, 0.7))) * 90, rotate: -5 + wave(s, 5) * 1.5 }; }}>
        <Rect x={38} y={52} width={76} height={80} rx={9} fill={paint.paper} stroke={paint.line} strokeWidth={1.5} />
        <Rect x={62} y={46} width={28} height={11} rx={5} fill={paint.gold} />
        {rows.map((y, n) => (
          <G key={y}>
            <Circle cx={52} cy={y} r={5.5} fill="none" stroke={paint.line} strokeWidth={1.8} />
            <Path d={`M65 ${y} H${[102, 94, 99][n]}`} stroke={paint.line} strokeWidth={4} strokeLinecap="round" />
            <DrawnPath d={`M48.500 ${y} l3 3.500 l7 -8`} length={16} stroke={paint.ink} strokeWidth={2.8} drawn={(s) => { 'worklet'; const p = cycle(s, 6, 0.75); return easeOut(span(p, 0.08 + n * 0.17, 0.18 + n * 0.17)) + span(p, 0.93, 1); }} />
          </G>
        ))}
      </Part>
      {/* a calendar with today hopping along */}
      <Part box={[240, 44, 92, 92]} move={(s, i) => { 'worklet'; return { y: wave(s, 5, 0.4) * 3 + (1 - pop(span(i, 0.3, 0.85))) * 90, rotate: 4 + wave(s, 6) * 1.5 }; }}>
        <Rect x={250} y={56} width={72} height={70} rx={9} fill={paint.paper} stroke={paint.line} strokeWidth={1.5} />
        <Path d="M250 74 V65 a9 9 0 0 1 9 -9 h54 a9 9 0 0 1 9 9 V74 Z" fill={paint.tree} />
        <Path d="M266 51 v9 M306 51 v9" stroke={paint.ink} strokeWidth={3} strokeLinecap="round" />
        {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <Circle key={`${r}${c}`} cx={263 + c * 15.3} cy={86 + r * 14} r={3.2} fill={paint.line} />))}
      </Part>
      <Part box={[240, 44, 92, 92]} move={(s, i) => { 'worklet'; const p = cycle(s, 12) * 12; const n = Math.floor(p); const f = easeOut(span(p - n, 0.6, 1)); const col = n % 4; const row = Math.floor(n / 4); const nextCol = (n + 1) % 4; const nextRow = Math.floor(((n + 1) % 12) / 4); return { x: (col + (nextCol - col) * f) * 15.3, y: (row + (nextRow - row) * f) * 14 + wave(s, 5, 0.4) * 3 - Math.sin(f * Math.PI) * 6, opacity: span(i, 0.8, 1) }; }}>
        <Circle cx={263} cy={86} r={6} fill={paint.gold} />
      </Part>
      <Ground layer="near" paint={paint} />
      <Glint x={132} y={42} phase={0.2} color={paint.gold} />
      <Glint x={232} y={38} size={0.7} phase={0.7} color={paint.gold} />
      <DriftingLeaf x={120} period={15} phase={0.5} paint={paint} />
    </>
  );
}
