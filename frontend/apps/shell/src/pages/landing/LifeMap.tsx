import styled, { keyframes } from 'styled-components'
import { ButterflyMark } from '@ledgr/ui'
import { IndianRupee, HeartPulse, Briefcase, CheckSquare } from '@ct/shared/icons'

const flow = keyframes`to { stroke-dashoffset: -28; }`
const float = keyframes`0%, 100% { translate: 0 0; } 50% { translate: 0 -6px; }`

const Stage = styled.div`
  position: relative; width: 100%; max-width: 560px; aspect-ratio: 4 / 3; margin: 0 auto;
  svg.lines { position: absolute; inset: 0; width: 100%; height: 100%; }
  svg.lines path { fill: none; stroke: ${({ theme }) => theme.color.sageText}; stroke-opacity: 0.45; stroke-width: 2; stroke-linecap: round; stroke-dasharray: 2 12; }
  @media (prefers-reduced-motion: no-preference) { svg.lines path { animation: ${flow} 1.6s linear infinite; } }
`
const Node = styled.div<{ $x: number; $y: number; $delay: number; $hub?: boolean }>`
  position: absolute; left: ${({ $x }) => $x}%; top: ${({ $y }) => $y}%; transform: translate(-50%, -50%);
  display: flex; flex-direction: column; align-items: center; gap: ${({ theme }) => theme.spacing[1.5]};
  padding: ${({ theme, $hub }) => ($hub ? theme.spacing[5] : theme.spacing[3])};
  min-width: ${({ $hub }) => ($hub ? '0' : '26%')};
  border-radius: ${({ theme, $hub }) => ($hub ? '9999px' : theme.radii.lg)};
  background: ${({ theme }) => theme.color.card}; border: 1px solid ${({ theme }) => theme.color.border};
  color: ${({ theme }) => theme.color.sageText};
  span { font-size: ${({ theme }) => theme.typography.fontSize.sm}; font-weight: 600; color: ${({ theme }) => theme.color.foreground}; white-space: nowrap; }
  @media (prefers-reduced-motion: no-preference) { animation: ${float} 5s ease-in-out ${({ $delay }) => $delay}s infinite; }
`

const NODES = [
  { name: 'Money', Icon: IndianRupee, x: 18, y: 17 },
  { name: 'Health', Icon: HeartPulse, x: 82, y: 17 },
  { name: 'Career', Icon: Briefcase, x: 18, y: 83 },
  { name: 'Plans', Icon: CheckSquare, x: 82, y: 83 },
]

export function LifeMap() {
  return (
    <Stage role="img" aria-label="Money, health, career and plans, all connected to PAOS">
      <svg className="lines" viewBox="0 0 400 300" aria-hidden>
        <path d="M72 51 Q150 70 200 150" /><path d="M328 51 Q250 70 200 150" />
        <path d="M72 249 Q150 230 200 150" /><path d="M328 249 Q250 230 200 150" />
      </svg>
      {NODES.map(({ name, Icon, x, y }, i) => (
        <Node key={name} $x={x} $y={y} $delay={i * 0.6} aria-hidden><Icon size={26} /><span>{name}</span></Node>
      ))}
      <Node $x={50} $y={50} $delay={0} $hub aria-hidden><ButterflyMark size={64} /></Node>
    </Stage>
  )
}
