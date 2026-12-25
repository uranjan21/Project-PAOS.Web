import styled from 'styled-components'
import { Link } from 'react-router-dom'

const max = '1120px'

export const PageWrapper = styled.div`
  min-height: 100dvh;
  section[id] { scroll-margin-top: ${({ theme }) => theme.spacing[4]}; }
  background: ${({ theme }) => theme.color.background};
  color: ${({ theme }) => theme.color.foreground};
`

export const Header = styled.header`
  max-width: ${max};
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing[5]};
  display: flex;
  align-items: center;
  justify-content: space-between;
`

export const Logo = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2.5]};
  font-weight: 700;
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  color: ${({ theme }) => theme.color.foreground};
  text-decoration: none;
`

export const HeaderNav = styled.nav`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[4]};
  a:not([class*="Button"]) {
    color: ${({ theme }) => theme.color.mutedForeground};
    text-decoration: none;
    font-weight: 500;
    font-size: ${({ theme }) => theme.typography.fontSize.sm};
  }
  .secondary { @media (max-width: 860px) { display: none; } }
`

export const Hero = styled.section`
  max-width: ${max};
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing[12]} ${({ theme }) => theme.spacing[5]} 0;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: ${({ theme }) => theme.spacing[12]};
  align-items: center;
  @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); padding-top: ${({ theme }) => theme.spacing[6]}; }
`

export const Eyebrow = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing[4]};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.sageText};
`

export const HeroTitle = styled.h1`
  margin: 0 0 ${({ theme }) => theme.spacing[5]};
  font-size: clamp(2.25rem, 5vw, 3.5rem);
  line-height: 1.08;
  letter-spacing: -0.035em;
  font-weight: 600;
  text-wrap: balance;
`

export const HeroSubtitle = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing[8]};
  max-width: 52ch;
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  line-height: 1.6;
  color: ${({ theme }) => theme.color.mutedForeground};
`

export const CTARow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing[3]};
`

export const TrustLine = styled.p`
  margin: ${({ theme }) => theme.spacing[4]} 0 0;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.color.mutedForeground};
`

export const Section = styled.section`
  max-width: ${max};
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing[16]} ${({ theme }) => theme.spacing[5]} 0;
`

export const SectionLabel = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing[2]};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.sageText};
`

export const SectionTitle = styled.h2`
  margin: 0 0 ${({ theme }) => theme.spacing[8]};
  font-size: clamp(1.5rem, 3vw, 2.125rem);
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-weight: 600;
  text-wrap: balance;
`

export const SectionIntro = styled.p`
  margin: -${({ theme }) => theme.spacing[5]} 0 ${({ theme }) => theme.spacing[6]};
  color: ${({ theme }) => theme.color.mutedForeground};
`

export const Grid = styled.div<{ $min: number }>`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(${({ $min }) => $min}px, 100%), 1fr));
  gap: ${({ theme }) => theme.spacing[4]};
`

export const Card = styled.div`
  padding: ${({ theme }) => theme.spacing[6]};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  h3 { margin: 0 0 ${({ theme }) => theme.spacing[2]}; font-size: ${({ theme }) => theme.typography.fontSize.md}; font-weight: 600; }
  p { margin: 0; line-height: 1.6; color: ${({ theme }) => theme.color.mutedForeground}; }
`

export const Quote = styled.h3`
  && { font-size: ${({ theme }) => theme.typography.fontSize.xl}; line-height: 1.35; margin-bottom: ${({ theme }) => theme.spacing[3]}; }
`

export const IconTile = styled.div`
  margin-bottom: ${({ theme }) => theme.spacing[3]};
  color: ${({ theme }) => theme.color.sageText};
`

export const Promise = styled.p`
  && { margin-bottom: ${({ theme }) => theme.spacing[4]}; color: ${({ theme }) => theme.color.foreground}; font-size: ${({ theme }) => theme.typography.fontSize.xl}; }
`

export const FeatureList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[2]};
  color: ${({ theme }) => theme.color.mutedForeground};
  li { display: flex; align-items: flex-start; gap: ${({ theme }) => theme.spacing[2]}; line-height: 1.45; }
  svg { color: ${({ theme }) => theme.color.sageText}; flex-shrink: 0; margin-top: 3px; }
`

export const Tinted = styled.div`
  padding: ${({ theme }) => theme.spacing[5]};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.color.sage};
  color: ${({ theme }) => theme.color.sageText};
  h3 { margin: 0 0 ${({ theme }) => theme.spacing[2]}; font-size: ${({ theme }) => theme.typography.fontSize.md}; font-weight: 600; }
  p { margin: 0; line-height: 1.55; }
`

export const StepNumber = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  font-weight: 600;
  color: ${({ theme }) => theme.color.sageText};
  margin-bottom: ${({ theme }) => theme.spacing[3]};
`

export const Compare = styled.table`
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  th, td { padding: ${({ theme }) => theme.spacing[4]}; text-align: left; vertical-align: top; border-top: 1px solid ${({ theme }) => theme.color.border}; }
  thead th { border-top: 0; font-weight: 600; }
  tbody th { font-weight: 500; color: ${({ theme }) => theme.color.mutedForeground}; width: 34%; }
  @media (max-width: 520px) { font-size: ${({ theme }) => theme.typography.fontSize.sm}; th, td { padding: ${({ theme }) => theme.spacing[2.5]}; } }
`

export const Faq = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
  gap: ${({ theme }) => theme.spacing[3]};
  align-items: start;
  details { background: ${({ theme }) => theme.color.card}; border: 1px solid ${({ theme }) => theme.color.border}; border-radius: ${({ theme }) => theme.radii.lg}; padding: 0 ${({ theme }) => theme.spacing[5]}; }
  summary { cursor: pointer; font-weight: 600; padding: ${({ theme }) => theme.spacing[4]} 0; min-height: 24px; }
  summary:focus-visible { outline: 2px solid ${({ theme }) => theme.color.sageText}; outline-offset: 2px; }
  p { margin: 0 0 ${({ theme }) => theme.spacing[4]}; line-height: 1.6; color: ${({ theme }) => theme.color.mutedForeground}; }
`

export const FinalCTA = styled.section`
  max-width: ${max};
  margin: ${({ theme }) => theme.spacing[16]} auto 0;
  padding: 0 ${({ theme }) => theme.spacing[5]};
  > div {
    border-radius: ${({ theme }) => theme.radii.xl};
    background: ${({ theme }) => theme.color.goldSoft};
    padding: ${({ theme }) => theme.spacing[12]} ${({ theme }) => theme.spacing[6]};
    text-align: center;
  }
  h2 { margin: 0 0 ${({ theme }) => theme.spacing[2]}; font-size: clamp(1.5rem, 3vw, 2rem); letter-spacing: -0.02em; font-weight: 600; }
  p { margin: 0 0 ${({ theme }) => theme.spacing[6]}; color: ${({ theme }) => theme.color.mutedForeground}; }
`

export const Footer = styled.footer`
  max-width: ${max};
  margin: ${({ theme }) => theme.spacing[12]} auto 0;
  padding: ${({ theme }) => theme.spacing[6]} ${({ theme }) => theme.spacing[5]} ${({ theme }) => theme.spacing[10]};
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing[3]};
  justify-content: space-between;
  border-top: 1px solid ${({ theme }) => theme.color.border};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.color.mutedForeground};
  .links { display: flex; gap: ${({ theme }) => theme.spacing[4]}; }
  a { color: inherit; text-decoration: none; }
  a:hover { color: ${({ theme }) => theme.color.foreground}; }
`

export const Spacer = styled.div`
  height: ${({ theme }) => theme.spacing[8]};
`
