/**
 * The app's animated illustrations (phone `ui/Scene`). Colours are theme tokens, so they follow the
 * palette and light/dark. Decoration only. The drawing is always whole: never crop it or put text on it.
 */
import type { ComponentType } from 'react'
import { useTheme } from 'styled-components'
import { Career, Finance, Health, Meadow, Planner } from './areas'
import { useScenePaint, type ScenePaint } from './backdrop'
import { SCENE_H, SCENE_W, Stage, StageView } from './stage'
import { DoneScene, ErrorScene, LostScene, OpeningScene, SearchScene } from './states'
import { cycle, pop, span, wave } from './timing'

const SCENES = {
  meadow: Meadow,
  finance: Finance,
  health: Health,
  career: Career,
  planner: Planner,
  search: SearchScene,
  lost: LostScene,
  error: ErrorScene,
  done: DoneScene,
  opening: OpeningScene,
} satisfies Record<string, ComponentType<{ paint: ScenePaint }>>

export type SceneKind = keyof typeof SCENES
export const SCENE_KINDS = Object.keys(SCENES) as SceneKind[]

export interface SceneProps {
  kind?: SceneKind
  /** Largest height in px; the width follows, so nothing is cut off. */
  height?: number
  /** Floats in the middle of an area scene, to say what the page is about. */
  icon?: ComponentType<{ size?: number; color?: string }>
  className?: string
}

export function Scene({ kind = 'meadow', height, icon: Icon, className }: SceneProps) {
  const paint = useScenePaint()
  const t = useTheme()
  const Drawing = SCENES[kind]
  const bob = (s: number) => wave(s, 4) * 4
  return (
    <Stage key={kind} maxWidth={height ? (height * SCENE_W) / SCENE_H : SCENE_W} className={className}>
      <Drawing paint={paint} />
      {Icon && (
        <>
          <StageView at={[180, 94]} move={(s, i) => { const p = cycle(s, 3); return { y: bob(s), scale: 1 + p * 0.7, opacity: (1 - p) * 0.5 * span(i, 0.7, 1) } }}>
            <circle r={31} fill="none" stroke={t.color.primary} strokeWidth={2} />
          </StageView>
          <StageView at={[180, 94]} move={(s, i) => ({ y: bob(s), scale: pop(span(i, 0.3, 0.85)) })}>
            <circle r={31.5} fill={t.color.card} stroke={t.color.border} />
            <g transform="translate(-14 -14)"><Icon size={28} color={t.color.sageText} /></g>
          </StageView>
        </>
      )}
    </Stage>
  )
}
