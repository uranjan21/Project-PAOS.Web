/**
 * Phone-parity building blocks for the Health + Career pages (mirrors mobile/src/ui + modules/health/ui/parts.tsx):
 * cream hairline cards, one green hero per screen, rounded cream item rows, uppercase eyebrows,
 * sage/gold pills, tick circles, progress lines. Theme tokens only; no shadows.
 */
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import styled from 'styled-components'
import { Card, ProgressBar, pulse, usePulse } from '@ledgr/ui'
import { Form, PageGrid } from './ui'

/** Page frame = the 12-col PageGrid from ./ui (children span the full row unless they set a span). */
export const Page = PageGrid
/** Grid cell with a flat heading; `$span` columns on desktop (2-col <1100, 1-col <768). */
export const Block = styled.section<{ $span?: number }>`
  display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[3]};min-width:0;
  ${({ $span }) => ($span ? `grid-column:span ${$span};@media (max-width:1099px){grid-column:1 / -1;}` : '')}
  /* A section is a panel, like the rest of the desktop kit; the cards inside it lose their own frame. */
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};
  padding:${({ theme }) => theme.spacing[4]};
  & > [data-flat]{border:0;padding:0;background:transparent;box-shadow:none;border-radius:0;}
  & > [data-flat] ~ [data-flat]{border-top:1px solid ${({ theme }) => theme.color.subtle};padding-top:${({ theme }) => theme.spacing[3]};}
`
export const Flex = styled.div<{ $gap?: number; $wrap?: boolean }>`
  display:flex;align-items:center;gap:${({ theme, $gap }) => theme.spacing[($gap ?? 3) as 3]};${({ $wrap }) => ($wrap ? 'flex-wrap:wrap;' : '')}
`
export const Grow = styled.div`flex:1;min-width:0;`
export const Two = styled.div`
  display:grid;gap:${({ theme }) => theme.spacing[3]};grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));
`

const Txt = styled.div<{ $strong?: boolean; $muted?: boolean; $small?: boolean; $num?: boolean }>`
  font-size:${({ theme, $small }) => ($small ? theme.typography.fontSize.xs : theme.typography.fontSize.base)};
  font-weight:${({ $strong }) => ($strong ? 600 : 400)};
  color:${({ theme, $muted }) => ($muted ? theme.color.mutedForeground : theme.color.foreground)};
  ${({ $num }) => ($num ? 'font-variant-numeric:tabular-nums;' : '')}
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
`
export const Strong = ({ children }: { children: ReactNode }) => <Txt $strong>{children}</Txt>
export const Sub = ({ children }: { children: ReactNode }) => <Txt $muted $small>{children}</Txt>
export const Note = styled.p`margin:0;font-size:${({ theme }) => theme.typography.fontSize.sm};color:${({ theme }) => theme.color.mutedForeground};line-height:1.5;`

/** Screen title (phone `Screen` header): it shows in the shell's one-line header; only actions stay in the page. */
const TitleRow = styled.div`display:flex;align-items:flex-end;gap:${({ theme }) => theme.spacing[3]};flex-wrap:wrap;`
const H1 = styled.h1`margin:0;font-size:${({ theme }) => theme.typography.fontSize['2xl']};font-weight:600;letter-spacing:-0.01em;color:${({ theme }) => theme.color.foreground};`
export function PageTitle({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <TitleRow>
      <Grow><H1>{title}</H1>{subtitle && <Note style={{ marginTop: 2 }}>{subtitle}</Note>}</Grow>
      {action}
    </TitleRow>
  )
}

/** Section header (phone `SectionHeader`): title, optional subtitle, optional gold text action. */
const SecRow = styled.div`display:flex;align-items:baseline;gap:${({ theme }) => theme.spacing[2]};`
const SecTitle = styled.h2`margin:0;font-size:${({ theme }) => theme.typography.fontSize.lg};font-weight:600;color:${({ theme }) => theme.color.foreground};`
export const TextAction = styled.button`
  all:unset;cursor:pointer;font-size:${({ theme }) => theme.typography.fontSize.sm};font-weight:600;color:${({ theme }) => theme.color.accentText};
  &:hover{text-decoration:underline;} &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;border-radius:4px;}
`
export function Section({ title, subtitle, action, span, children }: { title?: ReactNode; subtitle?: ReactNode; action?: ReactNode; span?: number; children: ReactNode }) {
  return (
    <Block $span={span}>
      {title && <SecRow><Grow><SecTitle>{title}</SecTitle>{subtitle && <Note>{subtitle}</Note>}</Grow>{action}</SecRow>}
      {children}
    </Block>
  )
}

/** Uppercase eyebrow label. */
export const Label = styled.div<{ $onHero?: boolean }>`
  font-size:${({ theme }) => theme.typography.fontSize.xs};font-weight:600;letter-spacing:.06em;text-transform:uppercase;
  color:${({ theme, $onHero }) => ($onHero ? theme.color.heroMuted : theme.color.mutedForeground)};
`

/** Hero card: the one green card per screen. */
const HeroFigure = styled.div`
  font-size:${({ theme }) => theme.typography.fontSize['4xl']};font-weight:600;line-height:1.15;margin-top:${({ theme }) => theme.spacing[2]};
  color:${({ theme }) => theme.color.heroForeground};font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;
`
const HeroLine = styled.div`color:${({ theme }) => theme.color.heroMuted};font-size:${({ theme }) => theme.typography.fontSize.base};margin-top:2px;`
export function Hero({ eyebrow, figure, line, action, stats }: { eyebrow: ReactNode; figure: ReactNode; line?: ReactNode; action?: ReactNode; stats?: { label: string; value: ReactNode }[] }) {
  return (
    <Card variant="hero" size="lg">
      <Label $onHero>{eyebrow}</Label>
      <HeroFigure>{figure}</HeroFigure>
      {line && <HeroLine>{line}</HeroLine>}
      {action && <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>{action}</div>}
      {stats && <Stats items={stats} onHero />}
    </Card>
  )
}

/** A card's divided stat strip (phone `CardStats`). */
const StatsWrap = styled.div<{ $hero?: boolean }>`
  display:flex;margin-top:${({ theme }) => theme.spacing[4]};padding-top:${({ theme }) => theme.spacing[3]};
  border-top:1px solid ${({ theme, $hero }) => ($hero ? 'rgba(255,255,255,.2)' : theme.color.border)};
`
const StatCell = styled.div<{ $hero?: boolean; $first: boolean }>`
  flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;
  padding-left:${({ theme, $first }) => ($first ? 0 : theme.spacing[3])};
  border-left:${({ $first, $hero, theme }) => ($first ? 'none' : `1px solid ${$hero ? 'rgba(255,255,255,.2)' : theme.color.border}`)};
  .l{font-size:${({ theme }) => theme.typography.fontSize.xs};color:${({ theme, $hero }) => ($hero ? theme.color.heroMuted : theme.color.mutedForeground)};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .v{font-size:${({ theme }) => theme.typography.fontSize.md ?? theme.typography.fontSize.base};font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    color:${({ theme, $hero }) => ($hero ? theme.color.heroForeground : theme.color.foreground)};}
`
export function Stats({ items, onHero }: { items: { label: string; value: ReactNode }[]; onHero?: boolean }) {
  return <StatsWrap $hero={onHero}>{items.map((s, i) => <StatCell key={s.label} $hero={onHero} $first={i === 0}><span className="l">{s.label}</span><span className="v">{s.value}</span></StatCell>)}</StatsWrap>
}

/** Flat hairline card, optional padding 0 for list cards. */
export const ListCard = styled(Card).attrs({ variant: 'flat', noPadding: true, 'data-flat': true } as object)`
  padding:0 ${({ theme }) => theme.spacing[4]};
`
export const BodyCard = styled(Card).attrs({ variant: 'flat', 'data-flat': true } as object)`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[3]};`

/** Row inside a list card: hairline divider, optional click. */
export const Line = styled.div<{ $click?: boolean; $dim?: boolean }>`
  display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};padding:${({ theme }) => theme.spacing[3]} 0;
  border-bottom:1px solid ${({ theme }) => theme.color.subtle};opacity:${({ $dim }) => ($dim ? 0.55 : 1)};
  &:last-child{border-bottom:0;}
  ${({ $click, theme }) => $click ? `cursor:pointer;&:hover{background:${theme.color.muted};border-radius:${theme.radii.sm};margin:0 -8px;padding-left:8px;padding-right:8px;}` : ''}
`
/** Rounded cream item row on its own (phone `itemRow`). */
export const ItemRow = styled.div<{ $click?: boolean; $dim?: boolean }>`
  display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};padding:${({ theme }) => theme.spacing[3]};
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};
  opacity:${({ $dim }) => ($dim ? 0.55 : 1)};
  ${({ $click, theme }) => $click ? `cursor:pointer;&:hover{background:${theme.color.muted};}&:focus-visible{outline:2px solid ${theme.color.ring};outline-offset:2px;}` : ''}
`
export const ItemStack = styled.div`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[2]};`
export const Main = styled.div`flex:1;min-width:0;display:flex;flex-direction:column;`

/** Bare line glyph thumb (phone `IconTile`). */
export const Thumb = styled.span<{ $color?: string }>`
  width:38px;height:38px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;border-radius:${({ theme }) => theme.radii.md};
  background:${({ theme }) => theme.color.sage};color:${({ theme, $color }) => $color ?? theme.color.sageText};
  & svg{width:20px;height:20px;stroke-width:1.7;}
`

/** Pill: sage for good news, gold for a nudge. */
export const Pill = styled.span<{ $tone?: 'sage' | 'gold' }>`
  display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;white-space:nowrap;
  font-size:${({ theme }) => theme.typography.fontSize.xs};font-weight:600;font-variant-numeric:tabular-nums;
  background:${({ theme, $tone }) => ($tone === 'gold' ? theme.color.goldSoft : theme.color.sage)};
  color:${({ theme, $tone }) => ($tone === 'gold' ? theme.color.accentText : theme.color.sageText)};
`

const TickButton = styled.button.attrs({ 'data-compact': true } as object)<{ $done: boolean }>`
  all:unset;box-sizing:border-box;cursor:pointer;flex-shrink:0;min-width:28px;height:28px;padding:0 6px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;
  font-size:${({ theme }) => theme.typography.fontSize.xs};font-weight:600;font-variant-numeric:tabular-nums;
  border:1.5px solid ${({ theme, $done }) => ($done ? theme.color.primary : theme.color.border)};
  background:${({ theme, $done }) => ($done ? theme.color.primary : 'transparent')};
  color:${({ theme, $done }) => ($done ? theme.color.primaryForeground : theme.color.foreground)};
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
  &:disabled{opacity:.5;cursor:default;}
  & svg{width:14px;height:14px;stroke-width:2.6;}
  transition:background-color ${({ theme }) => theme.motion.duration.fast},border-color ${({ theme }) => theme.motion.duration.fast};
  /* Bigger to hit than to look at, with a mouse too. */
  position:relative;&::before{content:'';position:absolute;inset:-6px;}
  ${pulse}
`
/** Round tick (phone `TickCircle`): green fill and one pulse when done. */
export function Tick({ $done, ...rest }: ComponentPropsWithoutRef<'button'> & { $done: boolean }) {
  const beat = usePulse($done)
  return <TickButton type="button" aria-pressed={$done} {...rest} $done={$done} data-pulse={beat || undefined} />
}

/** Label + value + progress bar (phone `MacroLine`). */
export function MacroLine({ label, value, target, unit, color }: { label: string; value: number; target: number; unit: string; color?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 0 }}>
      <Flex $gap={2}><Grow><Strong>{label}</Strong></Grow><Sub><b style={{ fontWeight: 600 }}>{Math.round(value).toLocaleString('en-IN')}</b> / {Math.round(target).toLocaleString('en-IN')} {unit}</Sub></Flex>
      <ProgressBar value={target > 0 ? value / target : 0} color={color} overColor={color} aria-label={label} />
    </div>
  )
}

/** Soft stat tile (phone `StatTile`). */
export function StatTile({ icon, label, value, hint }: { icon?: ReactNode; label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <Card variant="flat" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Flex $gap={2}>{icon && <Thumb style={{ width: 32, height: 32 }}>{icon}</Thumb>}<Label>{label}</Label></Flex>
      <div style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      {hint && <Sub>{hint}</Sub>}
    </Card>
  )
}

/** Form pieces inside sheets. */
export const SheetForm = Form
export const FieldLabel = styled.label`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[1]};font-size:${({ theme }) => theme.typography.fontSize.sm};font-weight:500;color:${({ theme }) => theme.color.foreground};`
export const Actions = styled.div`display:flex;align-items:center;gap:${({ theme }) => theme.spacing[2]};margin-top:${({ theme }) => theme.spacing[2]};`
export const Spread = styled.div`flex:1;`
export const Dim = styled.span`color:${({ theme }) => theme.color.mutedForeground};`
export const Name = styled.div<{ $dim?: boolean }>`font-weight:600;font-size:${({ theme }) => theme.typography.fontSize.md};color:${({ theme, $dim }) => ($dim ? theme.color.mutedForeground : theme.color.foreground)};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;`


/** Desktop layout system lives in ./ui; re-exported so Health / Career / Planner import from one place. */
export { GridFull, Panel, PageHead, KpiStrip, KpiTile, Spark, SplitPane, CardGrid } from './ui'
export { PageGrid }
