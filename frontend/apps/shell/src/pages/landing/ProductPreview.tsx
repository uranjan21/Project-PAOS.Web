import styled, { keyframes } from 'styled-components'
import { rise, useCountUp } from './motion'

const grow = keyframes`from { width: 0; }`

const Frame = styled.figure`
  margin: 0; min-width: 0;
  display: grid; grid-template-columns: 1fr 1fr; gap: ${({ theme }) => theme.spacing[3]};
  @media (prefers-reduced-motion: no-preference) {
    > div { animation: ${rise} 400ms cubic-bezier(0, 0, 0.2, 1) both; }
    > div:nth-child(2) { animation-delay: 80ms; }
    > div:nth-child(3) { animation-delay: 160ms; }
    > div:nth-child(4) { animation-delay: 240ms; }
    > div:nth-child(5) { animation-delay: 320ms; }
  }
  figcaption {
    grid-column: 1 / -1; text-align: center;
    font-size: ${({ theme }) => theme.typography.fontSize.sm}; color: ${({ theme }) => theme.color.mutedForeground};
  }
`
const Tile = styled.div<{ $wide?: boolean }>`
  grid-column: ${({ $wide }) => ($wide ? '1 / -1' : 'auto')};
  padding: ${({ theme }) => theme.spacing[5]};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  small { display: block; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; color: ${({ theme }) => theme.color.mutedForeground}; font-size: ${({ theme }) => theme.typography.fontSize.xs}; }
  strong { display: block; margin: ${({ theme }) => theme.spacing[2]} 0; font-size: ${({ theme }) => theme.typography.fontSize['2xl']}; font-weight: 600; font-variant-numeric: tabular-nums; }
  span { font-size: ${({ theme }) => theme.typography.fontSize.sm}; color: ${({ theme }) => theme.color.mutedForeground}; }
`
const Bar = styled.div<{ $pct: number }>`
  height: 6px; margin-top: ${({ theme }) => theme.spacing[3]}; border-radius: 9999px; background: ${({ theme }) => theme.color.sage};
  &::after { content: ''; display: block; height: 100%; width: ${({ $pct }) => $pct}%; border-radius: inherit; background: ${({ theme }) => theme.color.sageText}; }
  @media (prefers-reduced-motion: no-preference) { &::after { animation: ${grow} 900ms cubic-bezier(0, 0, 0.2, 1); } }
`
const Row = styled.div`
  display: flex; justify-content: space-between; gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => theme.spacing[2.5]} 0; border-top: 1px solid ${({ theme }) => theme.color.border};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
`

/** Illustrative only: invented figures, labelled as such. */
export function ProductPreview() {
  const spent = useCountUp(32450)
  const goal = useCountUp(48)
  const pay = useCountUp(14)
  return (
    <Frame aria-label="Example of a PAOS home screen with sample data">
      <Tile><small>Spent this month</small><strong>₹{spent.toLocaleString('en-IN')}</strong><span>of ₹50,000 budget</span><Bar $pct={65} /></Tile>
      <Tile><small>Habits today</small><strong>3 of 4</strong><span>12-day best streak</span><Bar $pct={75} /></Tile>
      <Tile><small>Goal: emergency fund</small><strong>{goal}%</strong><span>₹1.44 L of ₹3 L</span><Bar $pct={48} /></Tile>
      <Tile><small>Current pay</small><strong>+{pay}%</strong><span>since last review</span></Tile>
      <Tile $wide>
        <small>Up next</small>
        <Row><span>Pay electricity bill</span><span>Today</span></Row>
        <Row><span>Leg day</span><span>6:30 pm</span></Row>
        <Row><span>Finish system design module</span><span>Friday</span></Row>
      </Tile>
      <figcaption>Sample data</figcaption>
    </Frame>
  )
}
