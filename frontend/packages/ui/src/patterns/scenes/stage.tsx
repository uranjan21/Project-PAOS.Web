/**
 * The stage every illustration plays on (web version of the phone's `ui/scenes/stage`). One clock per
 * scene moves every part by writing to its SVG node, so React never re-renders while it plays. A scene is
 * drawn 360 × 160 and always shown whole; with reduced motion it stands still in its finished pose.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, type ReactNode, type SVGProps } from 'react'

export const SCENE_W = 360
export const SCENE_H = 160
/** Seconds in one turn of the clock. Loops fit a whole number of times, so the seam never shows. */
const LOOP = 60

type Tick = (s: number, i: number) => void
type StageValue = { add: (tick: Tick) => () => void; wide: boolean }
const StageContext = createContext<StageValue | null>(null)

export function useStage(): StageValue {
  const stage = useContext(StageContext)
  if (!stage) throw new Error('Scene parts must be inside <Stage>')
  return stage
}

export function Stage({ maxWidth = SCENE_W, className, children }: { maxWidth?: number; className?: string; children: ReactNode }) {
  const ticks = useRef(new Set<Tick>())
  const value = useRef<StageValue>({ wide: false, add: (t) => { ticks.current.add(t); return () => { ticks.current.delete(t) } } })

  useLayoutEffect(() => {
    const paint = (s: number, i: number) => ticks.current.forEach((t) => t(s, i))
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      paint(0, 1)
      return
    }
    paint(0, 0)
    const start = performance.now()
    let frame = 0
    const loop = (now: number) => {
      const elapsed = now - start
      paint((elapsed / 1000) % LOOP, Math.min(1, Math.max(0, (elapsed - 60) / 1300)))
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <StageContext.Provider value={value.current}>
      <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} aria-hidden="true" focusable="false" className={className}
        style={{ display: 'block', width: '100%', maxWidth, height: 'auto', margin: '0 auto', overflow: 'visible', pointerEvents: 'none' }}>
        {children}
      </svg>
    </StageContext.Provider>
  )
}

/** Where a part is at a moment. Distances are in scene units. */
export type Pose = { x?: number; y?: number; scale?: number; scaleX?: number; scaleY?: number; rotate?: number; opacity?: number }
/** `s` = seconds on the clock; `i` = 0..1 as the scene arrives. */
export type Move = (s: number, i: number) => Pose

function apply(node: SVGGElement, p: Pose, ox: number, oy: number) {
  const sx = (p.scale ?? 1) * (p.scaleX ?? 1)
  const sy = (p.scale ?? 1) * (p.scaleY ?? 1)
  node.setAttribute('transform', `translate(${(p.x ?? 0) + ox} ${(p.y ?? 0) + oy}) rotate(${p.rotate ?? 0}) scale(${sx} ${sy}) translate(${-ox} ${-oy})`)
  node.setAttribute('opacity', String(Math.min(1, Math.max(0, p.opacity ?? 1))))
}

/** One moving piece: `box` [x, y, width, height] is what it covers; `origin` is what it turns about. */
export function Part({ box, move, origin, children }: { box: readonly [number, number, number, number]; move?: Move; origin?: readonly [number, number]; children: ReactNode }) {
  const { add } = useStage()
  const ref = useRef<SVGGElement>(null)
  const latest = useRef(move)
  latest.current = move
  const ox = origin ? origin[0] : box[0] + box[2] / 2
  const oy = origin ? origin[1] : box[1] + box[3] / 2
  // Registered before the stage's own effect runs (children first), so the first paint places it.
  useLayoutEffect(() => add((s, i) => { if (ref.current && latest.current) apply(ref.current, latest.current(s, i), ox, oy) }), [add, ox, oy])
  return <g ref={ref}>{children}</g>
}

/** A line that draws itself: `drawn` goes 0 → 1 as it draws in and 1 → 2 as it wipes away. */
export function DrawnPath({ length, drawn, ...path }: { length: number; drawn: (s: number, i: number) => number } & SVGProps<SVGPathElement>) {
  const { add } = useStage()
  const ref = useRef<SVGPathElement>(null)
  const reach = length + 10
  const latest = useRef(drawn)
  latest.current = drawn
  useEffect(() => add((s, i) => { ref.current?.setAttribute('stroke-dashoffset', String((1 - latest.current(s, i)) * reach)) }), [add, reach])
  return <path ref={ref} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${reach} ${reach * 2}`} strokeDashoffset={0} {...path} />
}

/** Something that is not a drawing (the area's icon), centred on `at`. Children are drawn around 0,0. */
export function StageView({ at, move, children }: { at: readonly [number, number]; move: Move; children: ReactNode }) {
  return (
    <Part box={[at[0], at[1], 0, 0]} move={move}>
      <g transform={`translate(${at[0]} ${at[1]})`}>{children}</g>
    </Part>
  )
}
