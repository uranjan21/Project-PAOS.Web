import { useState } from 'react'
import type { ChangeEvent, ComponentPropsWithoutRef, ElementType, FormEvent, HTMLAttributes, ReactNode } from 'react'
import styled from 'styled-components'
import { Card, FormBusy, ProgressBar, pulse, useBusySubmit, usePulse, wipeIn } from '@ledgr/ui'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthLabel, shiftMonth } from './data'

/**
 * PAOS web primitives, mirroring the phone (mobile/src/ui + modules/money/ui):
 * cream page, hairline flat cards (radius 20), ONE green hero card per screen with CardStats under a hairline,
 * rounded cream rows (radius 18, soft icon thumbs), uppercase eyebrows, sage/goldSoft pills, text tabs, sage bars.
 * Other area pages (career/health/planner) import from here too, so keep export names stable.
 */

export const Stack = styled.div`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[4]};`
export const Row = styled.div`display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};min-width:0;@media (max-width:640px){flex-wrap:wrap;}`
export const Spacer = styled.div`flex:1;`
export const Grid = styled.div`
  display:grid;gap:${({ theme }) => theme.spacing[4]};grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
`
export const Eyebrow = styled.div`
  font-size:${({ theme }) => theme.typography.fontSize.sm};font-weight:600;letter-spacing:.08em;
  text-transform:uppercase;color:${({ theme }) => theme.color.mutedForeground};
`
export const Big = styled.div<{ $tone?: 'pos' | 'neg' }>`
  font-size:${({ theme }) => theme.typography.fontSize['3xl']};font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.01em;
  color:${({ theme, $tone }) => ($tone === 'neg' ? theme.color.destructive : theme.color.foreground)};
`
export const Muted = styled.span`color:${({ theme }) => theme.color.mutedForeground};font-size:${({ theme }) => theme.typography.fontSize.base};`
export const Amount = styled.span<{ $tone?: 'pos' | 'neg' }>`
  font-variant-numeric:tabular-nums;font-weight:500;white-space:nowrap;
  color:${({ theme, $tone }) => ($tone === 'neg' ? theme.color.destructive : $tone === 'pos' ? theme.color.success : 'inherit')};
`

/** Divided list inside a Card (phone `ListRow`): hairline `subtle` between rows. */
export const ListRow = styled.div`
  display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};
  padding:${({ theme }) => `${theme.spacing[3]} 0`};
  border-bottom:1px solid ${({ theme }) => theme.color.subtle};
  &:last-child{border-bottom:0;}
  @media (max-width:640px){flex-wrap:wrap;& > input:not([type='checkbox']),& > button[role='combobox']{flex:1 1 140px;}}
`
export const RowMain = styled.div`flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;`
export const Title = styled.div`font-weight:600;font-size:${({ theme }) => theme.typography.fontSize.md};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;`

/** Rounded cream row on its own (radius 18): the phone's transaction / account rows. */
export const RowCard = styled.div`
  display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};min-width:0;
  padding:${({ theme }) => `${theme.spacing[2]} ${theme.spacing[3]}`};
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:18px;
  transition:border-color .12s;
  &[data-click='1']{cursor:pointer;&:hover{border-color:${({ theme }) => theme.color.input};}}
`
const ThumbBox = styled.span<{ $c?: string }>`
  display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:42px;height:42px;border-radius:14px;
  background:${({ theme }) => theme.color.sage};color:${({ theme, $c }) => $c ?? theme.color.sageText};
  & > svg{width:20px;height:20px;stroke-width:1.7;}
`
/** Soft icon thumb (46px on phone; 42 here). */
export const Thumb = ({ children, color }: { children: ReactNode; color?: string }) => <ThumbBox aria-hidden $c={color}>{children}</ThumbBox>

/** Status / delta pill: sage = good, gold = warning. */
export const Pill = styled.span<{ $tone?: 'good' | 'warn' | 'neutral' }>`
  display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:9999px;white-space:nowrap;
  font-size:${({ theme }) => theme.typography.fontSize.sm};font-weight:600;
  background:${({ theme, $tone }) => ($tone === 'warn' ? theme.color.goldSoft : $tone === 'neutral' ? theme.color.muted : theme.color.sage)};
  color:${({ theme, $tone }) => ($tone === 'warn' ? theme.color.warningText : $tone === 'neutral' ? theme.color.mutedForeground : theme.color.sageText)};
`

/** Section header: semibold title + optional green "See all ›". */
const SectionRow = styled.div`display:flex;align-items:center;gap:8px;`
const SecTitle = styled.h2`margin:0;font-size:${({ theme }) => theme.typography.fontSize.lg};font-weight:600;color:${({ theme }) => theme.color.foreground};`
const SectionLink = styled.button`
  border:0;background:none;cursor:pointer;font:inherit;font-size:${({ theme }) => theme.typography.fontSize.base};font-weight:600;color:${({ theme }) => theme.color.primary};
  &:hover{text-decoration:underline;}
`
export function SectionHeader({ title, action, onAction, right }: { title: string; action?: string; onAction?: () => void; right?: ReactNode }) {
  return <SectionRow><SecTitle>{title}</SecTitle><Spacer />{right}{action && <SectionLink type="button" onClick={onAction}>{action} ›</SectionLink>}</SectionRow>
}

/**
 * The phone's progress ring: sage track, green fill, terracotta past 100%, an optional tick for where
 * today falls. Children sit in the middle.
 */
const RingBox = styled.span<{ $size: number }>`
  position:relative;display:inline-grid;place-items:center;flex:none;width:${({ $size }) => $size}px;height:${({ $size }) => $size}px;
  & > svg.ring{position:absolute;inset:0;transform:rotate(-90deg);}
  & > span{position:relative;display:grid;place-items:center;font-size:${({ theme }) => theme.typography.fontSize.sm};font-weight:600;font-variant-numeric:tabular-nums;line-height:1.1;text-align:center;}
  .track{stroke:${({ theme }) => theme.color.sage};}
  .fill{stroke:${({ theme }) => theme.color.sageText};transition:stroke-dashoffset 640ms cubic-bezier(0.2,0,0,1);}
  .fill[data-over="true"]{stroke:${({ theme }) => theme.color.destructive};}
  .mark{stroke:${({ theme }) => theme.color.foreground};}
  @media (prefers-reduced-motion: reduce){.fill{transition:none;}}
`
export function Ring({ value, size = 44, stroke = 4, marker, label, children }: { value: number; size?: number; stroke?: number; marker?: number; label?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r; const mid = size / 2
  const v = Number.isFinite(value) ? Math.max(0, value) : 0
  const shown = Math.min(1, v)
  return (
    <RingBox $size={size} role="img" aria-label={label ?? `${Math.round(v * 100)}%`}>
      <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="track" cx={mid} cy={mid} r={r} fill="none" strokeWidth={stroke} />
        {shown > 0.004 && <circle className="fill" data-over={v > 1} cx={mid} cy={mid} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown)} />}
        {marker != null && <line className="mark" x1={mid + r - stroke} y1={mid} x2={mid + r + stroke} y2={mid} strokeWidth={2} transform={`rotate(${marker * 360} ${mid} ${mid})`} />}
      </svg>
      <span aria-hidden="true">{children}</span>
    </RingBox>
  )
}

/** Bar: sage track, green fill, over = terracotta (phone `ProgressBar`). */
const HeroTrack = styled.div`[role='progressbar']{background:rgba(255,255,255,.2);}`
export function Bar({ $pct, $over, $color, $onHero }: { $pct: number; $over?: boolean; $color?: string; $onHero?: boolean }) {
  const v = Math.max(0, $pct) / 100
  const bar = <ProgressBar value={$over ? Math.max(v, 1.01) : Math.min(v, 1)} color={$color} />
  return $onHero ? <HeroTrack>{bar}</HeroTrack> : bar
}

/* ── Hero (phone `Card variant="primary"` + `CardStats`) ─────────────────────────────────────── */
const HeroInner = styled.div`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[3]};`
export const Hero = ({ children }: { children: ReactNode }) => <Card variant="hero" size="lg"><HeroInner>{children}</HeroInner></Card>
export const HeroLabel = styled.div`
  font-size:${({ theme }) => theme.typography.fontSize.sm};font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${({ theme }) => theme.color.heroMuted};
`
export const HeroAmount = styled.div`
  font-size:${({ theme }) => theme.typography.fontSize['5xl']};font-weight:600;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:${({ theme }) => theme.color.heroForeground};
`
export const HeroNote = styled.div`font-size:${({ theme }) => theme.typography.fontSize.base};color:${({ theme }) => theme.color.heroMuted};`
const StatsWrap = styled.div`
  display:grid;grid-auto-flow:column;grid-auto-columns:1fr;margin-top:${({ theme }) => theme.spacing[1]};padding-top:${({ theme }) => theme.spacing[3]};
  border-top:1px solid rgba(255,255,255,.18);
  & > div{padding:0 ${({ theme }) => theme.spacing[3]};border-left:1px solid rgba(255,255,255,.18);min-width:0;}
  & > div:first-child{padding-left:0;border-left:0;}
`
const StatLabel = styled.div`font-size:${({ theme }) => theme.typography.fontSize.sm};color:${({ theme }) => theme.color.heroMuted};`
const StatValue = styled.div`font-size:${({ theme }) => theme.typography.fontSize.md};font-weight:600;font-variant-numeric:tabular-nums;color:${({ theme }) => theme.color.heroForeground};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;`
export function CardStats({ items }: { items: { label: string; value: ReactNode }[] }) {
  return <StatsWrap>{items.map((i) => <div key={i.label}><StatLabel>{i.label}</StatLabel><StatValue>{i.value}</StatValue></div>)}</StatsWrap>
}

/** Summary card (phone `SummaryCard`): eyebrow, figure, optional note. */
export function SummaryCard({ label, value, tone, note }: { label: string; value: ReactNode; tone?: 'pos' | 'neg'; note?: ReactNode }) {
  return <Card><Stack style={{ gap: 6 }}><Eyebrow>{label}</Eyebrow><Big $tone={tone}>{value}</Big>{note && <Muted>{note}</Muted>}</Stack></Card>
}

const FormRoot = styled.form`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[3]};padding:${({ theme }) => theme.spacing[4]};`
/** Return the save promise from `onSubmit`: the submit button then shows it, and a second press can't save twice. */
export function Form({ onSubmit, ...rest }: Omit<ComponentPropsWithoutRef<'form'>, 'onSubmit'> & { as?: ElementType; onSubmit?: (e: FormEvent<HTMLFormElement>) => unknown }) {
  const [busy, submit] = useBusySubmit(onSubmit)
  return <FormBusy.Provider value={busy}><FormRoot aria-busy={busy || undefined} {...rest} onSubmit={onSubmit && submit} /></FormBusy.Provider>
}
export const Field = styled.label`
  display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[1]};
  font-size:${({ theme }) => theme.typography.fontSize.base};font-weight:500;
`

const NavBtn = styled.button`
  display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;cursor:pointer;
  border:1px solid ${({ theme }) => theme.color.border};background:${({ theme }) => theme.color.card};color:${({ theme }) => theme.color.foreground};
  &:hover{border-color:${({ theme }) => theme.color.input};}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
  & > svg{width:16px;height:16px;}
`
export function MonthNav({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Row style={{ gap: 8 }}>
      <NavBtn type="button" aria-label="Previous month" onClick={() => onChange(shiftMonth(value, -1))}><ChevronLeft /></NavBtn>
      <strong style={{ minWidth: 128, textAlign: 'center', fontWeight: 600 }}>{monthLabel(value)}</strong>
      <NavBtn type="button" aria-label="Next month" onClick={() => onChange(shiftMonth(value, 1))}><ChevronRight /></NavBtn>
    </Row>
  )
}

const CheckBox = styled.input.attrs({ type: 'checkbox' })`
  appearance:none;-webkit-appearance:none;flex-shrink:0;margin:0;width:24px;height:24px;border-radius:7px;cursor:pointer;
  border:2px solid ${({ theme }) => theme.color.foreground};background:transparent;display:grid;place-items:center;
  &:checked{border-color:${({ theme }) => theme.color.success};background:${({ theme }) => theme.color.success};}
  &:checked::after{content:'';width:10px;height:6px;border-left:2.5px solid ${({ theme }) => theme.color.card};border-bottom:2.5px solid ${({ theme }) => theme.color.card};transform:translateY(-1px) rotate(-45deg);}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
  /* 44px hit area around the 24px tick. */
  position:relative;
  &::before{content:'';position:absolute;inset:-8px;}
  @media (pointer:coarse),(max-width:767px){&::before{inset:-12px;}}
  transition:background-color ${({ theme }) => theme.motion.duration.fast},border-color ${({ theme }) => theme.motion.duration.fast};
  ${pulse}
`
/**
 * Phone-style square tick: outlined rounded square, green with a check when done. It answers at once and pulses;
 * return the save promise from `onChange` and it falls back to the real state when that settles.
 */
export function Check({ checked, onChange, ...rest }: Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'checked' | 'onChange'> & { checked: boolean; onChange: (e: ChangeEvent<HTMLInputElement>) => unknown }) {
  const [now, setNow] = useState<boolean | null>(null)
  const on = now ?? checked; const beat = usePulse(on)
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    if (now !== null) return
    setNow(e.target.checked)
    const end = () => setNow(null)
    Promise.resolve(onChange(e)).then(end, end)
  }
  return <CheckBox {...rest} checked={on} onChange={change} data-pulse={beat || undefined} />
}
/** Section heading like the phone's (semibold, deep green). */
export const SectionTitle = styled.h2`margin:0;font-size:${({ theme }) => theme.typography.fontSize.lg};font-weight:600;color:${({ theme }) => theme.color.primaryText};`

/* ── Desktop layout system (2026-12-21) ──────────────────────────────────────────────────────────
 * Web is not a phone copy: pages are a 12-column PageGrid (1 col <768px, 2 cols <1100px, 12 cols above),
 * KPI tiles instead of hero cards, Panels that span columns, SplitPane for list + detail.
 * Flat hairline surfaces, no shadows, tabular numerals on every figure.
 */
export const PageGrid = styled.div`
  display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:${({ theme }) => theme.spacing[4]};
  width:100%;max-width:1400px;margin:0 auto;align-items:stretch;
  :where(&) > *{grid-column:1 / -1;min-width:0;}
  @media (max-width:1099px){grid-template-columns:repeat(2,minmax(0,1fr));}
  @media (max-width:767px){grid-template-columns:minmax(0,1fr);}
`
/** Wrapper for a block that spans the whole PageGrid (headers, KPI strips, toolbars). */
export const GridFull = styled.div`grid-column:1 / -1;min-width:0;&:empty{display:none;}`

const PanelBox = styled.section<{ $span: number; $flush?: boolean }>`
  grid-column:${({ $span }) => ($span ? `span ${$span}` : 'auto')};min-width:0;
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};
  padding:${({ theme, $flush }) => ($flush ? `${theme.spacing[4]} 0 0` : theme.spacing[4])};
  display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[3]};
  /* Under 1100px the content area is too narrow for two panels side by side without leaving holes. */
  @media (max-width:1099px){grid-column:${({ $span }) => ($span ? '1 / -1' : 'auto')};}
`
const PanelHead = styled.div<{ $flush?: boolean }>`
  display:flex;flex-wrap:wrap;align-items:center;gap:${({ theme }) => theme.spacing[2]};min-width:0;
  ${({ theme, $flush }) => ($flush ? `padding:0 ${theme.spacing[4]};` : '')}
`
const PanelTitle = styled.h2`margin:0;font-size:${({ theme }) => theme.typography.fontSize.lg};font-weight:600;color:${({ theme }) => theme.color.foreground};`
const PanelSub = styled.div`font-size:${({ theme }) => theme.typography.fontSize.sm};color:${({ theme }) => theme.color.mutedForeground};`
/** Grid-span-aware flat card with a title / subtitle / actions header. `flush` = body runs edge to edge (tables, scroll lists). */
export function Panel({ span = 12, title, subtitle, actions, flush, children, ...rest }: { span?: number; title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; flush?: boolean; children?: ReactNode } & Omit<HTMLAttributes<HTMLElement>, 'title'>) {
  return (
    <PanelBox $span={span} $flush={flush} {...rest}>
      {(title || actions) && <PanelHead $flush={flush}><div style={{ flex: '1 1 140px', minWidth: 0 }}>{title && <PanelTitle>{title}</PanelTitle>}{subtitle && <PanelSub>{subtitle}</PanelSub>}</div>{actions}</PanelHead>}
      {children}
    </PanelBox>
  )
}

/** Title row with right-side actions (month nav, buttons). Use at the top of a page, inside GridFull. */
const HeadRow = styled.div`display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};flex-wrap:wrap;min-width:0;`
const HeadTitle = styled.h1`margin:0;font-size:${({ theme }) => theme.typography.fontSize['2xl']};font-weight:600;letter-spacing:-.01em;color:${({ theme }) => theme.color.foreground};`
export function PageHead({ title, subtitle, actions }: { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return <HeadRow><div style={{ flex: '1 1 220px', minWidth: 0 }}>{title && <HeadTitle>{title}</HeadTitle>}{subtitle && <PanelSub>{subtitle}</PanelSub>}</div>{actions}</HeadRow>
}

/** KPI tile: eyebrow, big tabular value, delta pill or sub-line, optional spark / progress. */
export const KpiStrip = styled.div<{ $min?: number }>`
  display:flex;flex-wrap:wrap;gap:${({ theme }) => theme.spacing[3]};
  & > *{flex:1 1 ${({ $min }) => $min ?? 190}px;}
  /* Two per row on phones; a last odd tile takes the whole row instead of leaving a hole. */
  @media (max-width:640px){& > *{flex-basis:calc(50% - ${({ theme }) => theme.spacing[3]});}}
`
const TileBox = styled.div<{ $click?: boolean }>`
  min-width:0;display:flex;flex-direction:column;gap:6px;padding:${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};
  ${({ $click, theme }) => ($click ? `cursor:pointer;&:hover{border-color:${theme.color.input};}` : '')}
`
const TileLabel = styled.div`
  font-size:${({ theme }) => theme.typography.fontSize.xs};font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${({ theme }) => theme.color.mutedForeground};
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
`
const TileValue = styled.div<{ $tone?: 'pos' | 'neg' }>`
  font-size:${({ theme }) => theme.typography.fontSize['3xl']};font-weight:600;line-height:1.1;letter-spacing:-.01em;font-variant-numeric:tabular-nums;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  /* Money must not truncate in a half-width tile. */
  @media (max-width:640px){font-size:clamp(1.05rem,5vw,1.6rem);}
  color:${({ theme, $tone }) => ($tone === 'neg' ? theme.color.destructive : $tone === 'pos' ? theme.color.success : theme.color.foreground)};
`
const TileSub = styled.div`font-size:${({ theme }) => theme.typography.fontSize.sm};color:${({ theme }) => theme.color.mutedForeground};display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-height:20px;`
const SparkSvg = styled.svg`${wipeIn}`
export function Spark({ values, color, height = 28 }: { values: number[]; color?: string; height?: number }) {
  if (values.length < 2) return null
  const max = Math.max(...values), min = Math.min(...values), span = max - min || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${height - 3 - ((v - min) / span) * (height - 6)}`).join(' ')
  return <SparkSvg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" width="100%" height={height} aria-hidden><polyline points={pts} fill="none" stroke={color ?? 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></SparkSvg>
}
const RingRow = styled.div`display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};min-width:0;`
export function KpiTile({ label, value, tone, delta, deltaTone, sub, progress, over, ring, spark, onClick }: {
  label: ReactNode; value: ReactNode; tone?: 'pos' | 'neg'; delta?: ReactNode; deltaTone?: 'good' | 'warn' | 'neutral'; sub?: ReactNode
  progress?: number; over?: boolean; ring?: number; spark?: number[]; onClick?: () => void
}) {
  return (
    <TileBox $click={!!onClick} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } } : undefined}>
      <TileLabel>{label}</TileLabel>
      {ring == null ? <TileValue $tone={tone}>{value}</TileValue> : <RingRow><Ring value={ring} size={52} stroke={5}>{Math.round(ring * 100)}%</Ring><TileValue $tone={tone}>{value}</TileValue></RingRow>}
      {(delta != null || sub != null) && <TileSub>{delta != null && <Pill $tone={deltaTone ?? 'neutral'}>{delta}</Pill>}{sub != null && <span style={{ minWidth: 'min(100%, 10ch)', flex: '1 1 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</span>}</TileSub>}
      {progress != null && <Bar $pct={progress * 100} $over={over} />}
      {spark && <Spark values={spark} />}
    </TileBox>
  )
}

/**
 * List + detail. Default: fixed list on the left (`$left` px), detail fills the right.
 * With `$right`: the main content fills the left and the detail pane is `$right` px wide on the right
 * (pass `$open={false}` to give the content the full row until something is selected).
 * Stacks under 1100px; the page then flows as a single column under 768px.
 */
export const SplitPane = styled.div<{ $left?: number; $right?: number; $open?: boolean }>`
  display:grid;gap:${({ theme }) => theme.spacing[4]};align-items:start;
  grid-template-columns:${({ $left, $right, $open }) => ($right ? ($open === false ? 'minmax(0,1fr)' : `minmax(0,1fr) minmax(320px,${$right}px)`) : `minmax(280px,${$left ?? 400}px) minmax(0,1fr)`)};
  @media (max-width:1099px){grid-template-columns:minmax(0,1fr);}
`
/** Dense multi-column list area inside a Panel (e.g. account cards). */
export const CardGrid = styled.div<{ $min?: number }>`
  display:grid;gap:${({ theme }) => theme.spacing[2]};grid-template-columns:repeat(auto-fill,minmax(min(100%,${({ $min }) => $min ?? 260}px),1fr));
`
