/**
 * Desktop kit (2026-12-21, step 2): the pieces every redesigned page shares.
 * DataTable (sort, select, keyboard), DetailPanel (right-hand pane of a SplitPane), charts with axes + hover
 * tooltips (BarChart, LineChart, Donut), category icons, hotkeys, and the loading / error / empty states.
 * Everything uses theme tokens and tabular numerals; no shadows.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import styled, { keyframes, useTheme } from 'styled-components'
import { Button, EmptyState, ErrorState, IconButton, Skeleton, wipeIn, wipeUp } from '@ledgr/ui'
import { Scene } from './scene'
import type { SceneKind } from './scene'
import { Banknote, Briefcase, Car, Clapperboard, Gift, GraduationCap, HeartPulse, House as Home, Landmark, Laptop, PiggyBank, Receipt, ShoppingBag, Utensils } from '@ct/shared/icons'
import { ArrowUp, CircleDot, CirclePlus, RotateCcw, X } from 'lucide-react'
import { errorText } from '@ct/shared/lib/utils'

/* ── Hotkeys ──────────────────────────────────────────────────────────────────────────────────── */
const typing = (t: EventTarget | null) => { const e = t as HTMLElement | null; return !!e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || e.isContentEditable || e.getAttribute?.('role') === 'combobox') }
/** Bare-key shortcuts (j, k, x, …) skip while typing in a field or when a modifier is held; "mod+n" style keys match ⌘ or Ctrl. */
export function useHotkeys(map: Record<string, (e: globalThis.KeyboardEvent) => void>, enabled = true) {
  const ref = useRef(map); ref.current = map
  useEffect(() => {
    if (!enabled) return
    const on = (e: globalThis.KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const mod = e.metaKey || e.ctrlKey
      const fn = mod ? ref.current[`mod+${k}`] : (e.altKey ? undefined : ref.current[k])
      if (!fn) return
      if (!mod && typing(e.target)) return
      if (!mod && document.querySelector('[role="dialog"]')) return
      e.preventDefault(); fn(e)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [enabled])
}

/* ── Category icons (finance category `icon` names → lucide) ─────────────────────────────────── */
const ICONS: Record<string, ReactNode> = {
  utensils: <Utensils />, home: <Home />, receipt: <Receipt />, landmark: <Landmark />, 'shopping-bag': <ShoppingBag />, 'heart-pulse': <HeartPulse />,
  car: <Car />, clapperboard: <Clapperboard />, 'graduation-cap': <GraduationCap />, circle: <CircleDot />, briefcase: <Briefcase />, laptop: <Laptop />,
  'piggy-bank': <PiggyBank />, 'rotate-ccw': <RotateCcw />, gift: <Gift />, 'circle-plus': <CirclePlus />, banknote: <Banknote />,
}
export const TINTS = ['gold', 'teal', 'sage', 'slate', 'rose', 'green', 'sky', 'violet', 'amber'] as const
const TINT_HEX: Record<string, string> = { gold: '#b8892b', teal: '#2f6b6b', sage: '#5b7a5e', slate: '#6b7280', rose: '#b4533f', green: '#2f7a4d', sky: '#2f6f9f', violet: '#6d4f9f', amber: '#b9731c' }
export const catColor = (c?: { color?: string; name?: string } | null) => TINT_HEX[c?.color ?? ''] ?? TINT_HEX[TINTS[(c?.name?.length ?? 0) % TINTS.length]]
const Chipbox = styled.span<{ $c: string; $s: number }>`
  display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:${({ $s }) => $s}px;height:${({ $s }) => $s}px;border-radius:${({ $s }) => Math.round($s * 0.32)}px;
  background:color-mix(in srgb, ${({ $c }) => $c} 16%, transparent);color:${({ $c }) => $c};
  & > svg{width:${({ $s }) => Math.round($s * 0.54)}px;height:${({ $s }) => Math.round($s * 0.54)}px;stroke-width:1.8;}
`
/** A tinted icon tile for a category (never blank: unknown icon names fall back to a dot, a missing category to a circle). */
export function CategoryIcon({ cat, size = 32, fallback }: { cat?: { icon?: string; color?: string; name?: string } | null; size?: number; fallback?: ReactNode }) {
  return <Chipbox aria-hidden $c={catColor(cat)} $s={size}>{(cat?.icon && ICONS[cat.icon]) || fallback || <CircleDot />}</Chipbox>
}

/* ── States ──────────────────────────────────────────────────────────────────────────────────── */
const SkelWrap = styled.div`display:flex;flex-direction:column;gap:10px;padding:${({ theme }) => theme.spacing[3]} 0;`
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return <SkelWrap role="status" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} style={{ height: 40, borderRadius: 10 }} />)}</SkelWrap>
}
export function PanelState({ loading, error, empty, emptyTitle, emptyHint, action, children, rows, scene }: { scene?: SceneKind; loading?: boolean; error?: unknown; empty?: boolean; emptyTitle?: string; emptyHint?: string; action?: ReactNode; children: ReactNode; rows?: number }) {
  if (loading) return <ListSkeleton rows={rows} />
  if (error) return <ErrorState title="Couldn’t load this" description={errorText(error, 'Try again in a moment.')} />
  if (empty) return <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px 0', flex: 1 }}><Scene kind={scene ?? 'meadow'} height={96} /><EmptyState title={emptyTitle ?? 'Nothing here yet'} description={emptyHint} action={action} /></div>
  return <>{children}</>
}

/* ── Toolbar / filter chips ──────────────────────────────────────────────────────────────────── */
export const Toolbar = styled.div`display:flex;align-items:center;gap:${({ theme }) => theme.spacing[2]};flex-wrap:wrap;min-width:0;`
export const FilterSelect = styled.select`
  height:36px;padding:0 28px 0 12px;border-radius:${({ theme }) => theme.radii.md};cursor:pointer;font:inherit;font-size:${({ theme }) => theme.typography.fontSize.base};
  border:1px solid ${({ theme }) => theme.color.input};background:${({ theme }) => theme.color.card};color:${({ theme }) => theme.color.foreground};max-width:180px;
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:1px;}
`
export const SearchField = styled.input.attrs({ type: 'search' })`
  height:36px;padding:0 12px;min-width:220px;flex:1;max-width:340px;border-radius:${({ theme }) => theme.radii.md};font:inherit;
  border:1px solid ${({ theme }) => theme.color.input};background:${({ theme }) => theme.color.card};color:${({ theme }) => theme.color.foreground};
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:1px;}
`
export const Kbd = styled.kbd`font:inherit;font-size:11px;padding:1px 5px;border-radius:5px;border:1px solid ${({ theme }) => theme.color.border};color:${({ theme }) => theme.color.mutedForeground};background:${({ theme }) => theme.color.muted};
  @media (pointer:coarse),(max-width:767px){button &{display:none;}}
`

/* ── DataTable ───────────────────────────────────────────────────────────────────────────────── */
export interface Col<T> { key: string; header: ReactNode; width?: string; align?: 'right' | 'left'; sort?: (a: T, b: T) => number; render: (row: T) => ReactNode; hideBelow?: number; grow?: boolean }
const TWrap = styled.div`
  overflow:auto;max-width:100%;outline:none;
  &:focus-visible{box-shadow:inset 0 0 0 2px ${({ theme }) => theme.color.ring};border-radius:${({ theme }) => theme.radii.md};}
`
const T = styled.table`
  width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:${({ theme }) => theme.typography.fontSize.base};
  th{position:sticky;top:0;z-index:1;text-align:left;font-size:${({ theme }) => theme.typography.fontSize.xs};font-weight:600;letter-spacing:.06em;text-transform:uppercase;
     color:${({ theme }) => theme.color.mutedForeground};background:${({ theme }) => theme.color.card};padding:8px 12px;border-bottom:1px solid ${({ theme }) => theme.color.border};white-space:nowrap;}
  th[data-r='1'],td[data-r='1']{text-align:right;}
  td{padding:9px 12px;border-bottom:1px solid ${({ theme }) => theme.color.subtle};vertical-align:middle;max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  @media (max-width: 480px){th,td{padding-left:6px;padding-right:6px;}}
  td > div{flex-wrap:nowrap;}
  tbody tr{cursor:default;}
  tbody tr[data-click='1']{cursor:pointer;}
  tbody tr:hover td{background:${({ theme }) => theme.color.muted};}
  tbody tr[data-active='1'] td{background:${({ theme }) => theme.color.sage};}
  tbody tr[data-sel='1'] td{background:${({ theme }) => theme.color.goldSoft};}
`
const SortBtn = styled.button`all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:4px;&:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};border-radius:4px;} svg{width:12px;height:12px;transition:transform ${({ theme }) => theme.motion.duration.normal};} svg[data-desc]{transform:rotate(180deg);}`
/* The whole cell ticks the row, not just the 16px box. */
const Hit = styled.label`display:inline-grid;place-items:center;cursor:pointer;padding:${({ theme }) => `${theme.spacing[2]} ${theme.spacing[3]}`};margin:-${({ theme }) => theme.spacing[2]} -${({ theme }) => theme.spacing[3]};@media (pointer:coarse),(max-width:767px){min-width:44px;min-height:44px;padding:0;}`
const Box = styled.input.attrs({ type: 'checkbox' })`width:16px;height:16px;cursor:pointer;accent-color:${({ theme }) => theme.color.primaryDeep};`

/**
 * Sortable, selectable table. Keyboard (when focused): ↓/j and ↑/k move the active row, Enter/o opens it,
 * x toggles its checkbox, Esc clears the selection. `rowTone` can group rows with a full-width heading.
 */
export function DataTable<T>({ rows, cols, id, activeId, onOpen, selected, onSelect, empty, sort: ctlSort, onSort, minWidth, ariaLabel, groupBy }: {
  rows: T[]; cols: Col<T>[]; id: (r: T) => string; activeId?: string | null; onOpen?: (r: T) => void
  selected?: Set<string>; onSelect?: (s: Set<string>) => void; empty?: ReactNode
  sort?: { key: string; dir: 'asc' | 'desc' } | null; onSort?: (s: { key: string; dir: 'asc' | 'desc' } | null) => void; minWidth?: number; ariaLabel?: string
  groupBy?: { key: (r: T) => string; head: (key: string, rows: T[]) => ReactNode }
}) {
  const [own, setOwn] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)
  const sort = ctlSort === undefined ? own : ctlSort; const setSort = onSort ?? setOwn
  const [cur, setCur] = useState<string | null>(null)
  const sorted = useMemo(() => {
    const c = cols.find((x) => x.key === sort?.key); if (!c?.sort) return rows
    const s = [...rows].sort(c.sort); return sort!.dir === 'desc' ? s.reverse() : s
  }, [rows, cols, sort])
  const wrap = useRef<HTMLDivElement>(null)
  /* Columns with `hideBelow` drop out when the table itself is narrower than that, so the key figures stay on screen. */
  const [width, setWidth] = useState(Infinity)
  useEffect(() => {
    const el = wrap.current; if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width)); ro.observe(el); return () => ro.disconnect()
  }, [])
  const shownCols = cols.filter((c) => !c.hideBelow || width >= c.hideBelow)
  const fits = (minWidth ?? 0) > width && shownCols.length < cols.length
  const cursor = activeId ?? cur
  const move = (d: number) => {
    if (!sorted.length) return
    const i = sorted.findIndex((r) => id(r) === cursor); const n = sorted[Math.max(0, Math.min(sorted.length - 1, i < 0 ? (d > 0 ? 0 : sorted.length - 1) : i + d))]
    setCur(id(n)); if (activeId !== undefined && onOpen) onOpen(n)
    requestAnimationFrame(() => wrap.current?.querySelector(`tr[data-id="${CSS.escape(id(n))}"]`)?.scrollIntoView({ block: 'nearest' }))
  }
  const onKey = (e: KeyboardEvent) => {
    if (typing(e.target) || e.metaKey || e.ctrlKey) return
    const row = sorted.find((r) => id(r) === cursor)
    if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); move(1) }
    else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); move(-1) }
    else if ((e.key === 'Enter' || e.key === 'o') && row && onOpen) { e.preventDefault(); onOpen(row) }
    else if (e.key === 'x' && row && onSelect && selected) { e.preventDefault(); toggle(id(row)) }
    else if (e.key === 'Escape' && selected?.size && onSelect) onSelect(new Set())
  }
  const toggle = (k: string) => { if (!onSelect || !selected) return; const n = new Set(selected); n.has(k) ? n.delete(k) : n.add(k); onSelect(n) }
  const all = !!selected && sorted.length > 0 && sorted.every((r) => selected.has(id(r)))
  const colSpan = shownCols.length + (onSelect ? 1 : 0)
  const head = (c: Col<T>) => {
    const on = sort?.key === c.key
    return <th key={c.key} data-r={c.align === 'right' ? 1 : undefined} style={{ width: c.width }} aria-sort={on ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      {c.sort ? <SortBtn type="button" onClick={() => setSort(!on ? { key: c.key, dir: 'asc' } : sort!.dir === 'asc' ? { key: c.key, dir: 'desc' } : null)}>{c.header}{on && <ArrowUp data-desc={sort!.dir === 'desc' || undefined} />}</SortBtn> : c.header}</th>
  }
  const line = (r: T) => {
    const k = id(r)
    return <tr key={k} data-id={k} data-click={onOpen ? 1 : undefined} data-active={k === activeId || k === cur ? 1 : undefined} data-sel={selected?.has(k) ? 1 : undefined}
      onClick={() => { setCur(k); onOpen?.(r) }}>
      {onSelect && <td style={{ width: 36 }} onClick={(e) => e.stopPropagation()}><Hit><Box aria-label="Select row" checked={!!selected?.has(k)} onChange={() => toggle(k)} /></Hit></td>}
      {shownCols.map((c) => <td key={c.key} data-r={c.align === 'right' ? 1 : undefined} style={c.grow ? { width: '100%', maxWidth: 0 } : undefined}>{c.render(r)}</td>)}
    </tr>
  }
  let body: ReactNode
  if (groupBy) {
    const groups = new Map<string, T[]>(); for (const r of sorted) { const k = groupBy.key(r); groups.set(k, [...(groups.get(k) ?? []), r]) }
    body = [...groups.entries()].map(([k, rs]) => <GroupRows key={k} head={<tr><td colSpan={colSpan} style={{ background: 'transparent', padding: '14px 12px 6px', borderBottom: 0 }}>{groupBy.head(k, rs)}</td></tr>}>{rs.map(line)}</GroupRows>)
  } else body = sorted.map(line)
  return (
    <TWrap ref={wrap} tabIndex={0} onKeyDown={onKey} role="region" aria-label={ariaLabel ?? 'Table'}>
      <T style={{ minWidth: fits ? undefined : minWidth }}>
        <thead><tr>{onSelect && <th style={{ width: 36 }}><Hit><Box aria-label="Select all" checked={all} onChange={() => onSelect!(all ? new Set() : new Set(sorted.map(id)))} /></Hit></th>}{shownCols.map(head)}</tr></thead>
        <tbody>{body}</tbody>
      </T>
      {sorted.length === 0 && empty}
    </TWrap>
  )
}
const GroupRows = ({ head, children }: { head: ReactNode; children: ReactNode }) => <>{head}{children}</>

/** Sticky bar shown above a table while rows are selected. */
const BulkBar = styled.div`
  display:flex;align-items:center;gap:${({ theme }) => theme.spacing[2]};flex-wrap:wrap;padding:8px 12px;border-radius:${({ theme }) => theme.radii.md};
  background:${({ theme }) => theme.color.goldSoft};color:${({ theme }) => theme.color.warningText};font-weight:600;
`
export function BulkActions({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  if (!count) return null
  return <BulkBar role="toolbar" aria-label="Bulk actions"><span>{count} selected</span><div style={{ flex: 1 }} />{children}<Button size="sm" variant="ghost" onClick={onClear}>Clear</Button></BulkBar>
}

/* ── Detail panel (right pane of a SplitPane) ────────────────────────────────────────────────── */
const unmask = keyframes`from{opacity:0;clip-path:inset(0 100% 0 0 round 20px);}to{opacity:1;clip-path:inset(0 round 20px);}`
const PanelRoot = styled.aside`
  /* Opens out of the list it belongs to. */
  animation:${unmask} ${({ theme }) => theme.motion.duration.slow} ${({ theme }) => theme.motion.easing.standard} backwards;
  min-width:0;background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};
  display:flex;flex-direction:column;position:sticky;top:12px;max-height:calc(100dvh - 120px);overflow:hidden;
  @media (max-width:899px){position:static;max-height:none;}
`
const PanelTop = styled.div`display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid ${({ theme }) => theme.color.border};h2{margin:0;flex:1;font-size:${({ theme }) => theme.typography.fontSize.lg};font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}`
const PanelBody = styled.div`padding:16px;overflow:auto;display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[3]};`
export function DetailPanel({ title, onClose, actions, children }: { title: ReactNode; onClose?: () => void; actions?: ReactNode; children: ReactNode }) {
  return <PanelRoot aria-label="Details"><PanelTop><h2>{title}</h2>{actions}{onClose && <IconButton aria-label="Close details" onClick={onClose}><X size={16} /></IconButton>}</PanelTop><PanelBody>{children}</PanelBody></PanelRoot>
}
export const Placeholder = styled.div`
  display:flex;align-items:center;justify-content:center;text-align:center;min-height:220px;padding:24px;border:1px dashed ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};
  color:${({ theme }) => theme.color.mutedForeground};font-size:${({ theme }) => theme.typography.fontSize.base};
`
export const KV = styled.div`display:grid;grid-template-columns:110px minmax(0,1fr);gap:6px 12px;align-items:center;font-size:${({ theme }) => theme.typography.fontSize.base};
  dt{color:${({ theme }) => theme.color.mutedForeground};margin:0;} dd{margin:0;min-width:0;font-variant-numeric:tabular-nums;}`

/* ── Chart plumbing ──────────────────────────────────────────────────────────────────────────── */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null); const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(() => setW(Math.round(el.getBoundingClientRect().width))); ro.observe(el); setW(Math.round(el.getBoundingClientRect().width))
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}
/** Round a max up to a "nice" axis top and return 4 evenly spaced ticks. */
export function niceTicks(max: number, n = 4): { top: number; ticks: number[] } {
  if (max <= 0) return { top: 1, ticks: [0, 1] }
  const raw = max / n; const mag = 10 ** Math.floor(Math.log10(raw)); const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  const top = step * n; return { top, ticks: Array.from({ length: n + 1 }, (_, i) => i * step) }
}
export const compactMoney = (paise: number) => {
  const r = paise / 100
  if (r >= 10000000) return `₹${+(r / 10000000).toFixed(1)}Cr`
  if (r >= 100000) return `₹${+(r / 100000).toFixed(1)}L`
  if (r >= 1000) return `₹${+(r / 1000).toFixed(1)}k`
  return `₹${Math.round(r)}`
}
const Tip = styled.div`
  position:absolute;z-index:5;pointer-events:none;transform:translate(-50%,-100%);padding:6px 10px;border-radius:10px;white-space:nowrap;font-size:12px;font-variant-numeric:tabular-nums;
  background:${({ theme }) => theme.color.foreground};color:${({ theme }) => theme.color.background};b{display:block;font-size:13px;}
`
const Axis = styled.div`font-size:11px;color:${({ theme }) => theme.color.mutedForeground};font-variant-numeric:tabular-nums;`
export const Legend = styled.div`display:flex;gap:14px;flex-wrap:wrap;font-size:${({ theme }) => theme.typography.fontSize.sm};color:${({ theme }) => theme.color.mutedForeground};span{display:inline-flex;align-items:center;gap:6px;}i{width:9px;height:9px;border-radius:3px;display:inline-block;}`

const Columns = styled.div`position:absolute;inset:0;display:flex;align-items:flex-end;gap:clamp(6px,2%,18px);padding:0 ${({ theme }) => theme.spacing[1]};${wipeUp}`
const Plot = styled.svg`display:block;${wipeIn}`

/** Column chart with a labelled y-axis, gridlines, value labels, hover tooltip. Empty months stay on the axis (value 0, muted baseline tick). */
export function BarChart({ data, height = 220, format = compactMoney, full = (v: number) => String(v), highlight, color }: {
  data: { key: string; label: string; value: number }[]; height?: number; format?: (v: number) => string; full?: (v: number) => string; highlight?: string; color?: string
}) {
  const th = useTheme(); const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(0, ...data.map((d) => d.value)); const { top, ticks } = niceTicks(max)
  const fill = color ?? th.color.sageText
  const plotH = height - 28
  return (
    <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: '44px minmax(0,1fr)', gap: 8 }} role="img" aria-label={`Chart: ${data.map((d) => `${d.label} ${full(d.value)}`).join(', ')}`}>
      <div style={{ position: 'relative', height: plotH }}>{ticks.map((t) => <Axis key={t} style={{ position: 'absolute', right: 0, bottom: `${(t / top) * 100}%`, transform: 'translateY(50%)' }}>{format(t)}</Axis>)}</div>
      <div>
        <div style={{ position: 'relative', height: plotH, borderBottom: `1px solid ${th.color.border}` }}>
          {ticks.slice(1).map((t) => <div key={t} style={{ position: 'absolute', left: 0, right: 0, bottom: `${(t / top) * 100}%`, borderTop: `1px dashed ${th.color.subtle}` }} />)}
          <Columns>
            {data.map((d, i) => (
              <div key={d.key} style={{ flex: 1, minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', position: 'relative' }}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.label}: ${full(d.value)}`}>
                {d.value > 0 && <Axis style={{ marginBottom: 3, color: th.color.foreground }}>{format(d.value)}</Axis>}
                <div style={{ width: '100%', maxWidth: 64, height: d.value > 0 ? `${Math.max(2, (d.value / top) * 100)}%` : 2, borderRadius: '8px 8px 2px 2px', background: d.key === highlight ? th.color.primary : fill, opacity: d.value === 0 ? 0.35 : hover === i || d.key === highlight ? 1 : 0.7, transition: 'opacity .12s' }} />
                {hover === i && <Tip style={{ left: '50%', bottom: `calc(${(d.value / top) * 100}% + ${d.value > 0 ? 24 : 8}px)` }}><b>{full(d.value)}</b>{d.label}</Tip>}
              </div>))}
          </Columns>
        </div>
        <div style={{ display: 'flex', gap: 'clamp(6px,2%,18px)', padding: '6px 4px 0' }}>{data.map((d) => <Axis key={d.key} style={{ flex: 1, textAlign: 'center', fontWeight: d.key === highlight ? 600 : 400, color: d.key === highlight ? th.color.foreground : undefined }}>{d.label}</Axis>)}</div>
      </div>
    </div>
  )
}

/** Line / area chart over ordered points with y-axis, x labels and nearest-point tooltip. `step` draws a stepped line (pay history). */
export function LineChart({ points, height = 220, format = (v: number) => String(v), full, color, step, zeroBase }: {
  points: { x: number; label: string; y: number }[]; height?: number; format?: (v: number) => string; full?: (v: number) => string; color?: string; step?: boolean; zeroBase?: boolean
}) {
  const th = useTheme(); const [ref, w] = useWidth(); const [hover, setHover] = useState<number | null>(null)
  const L = 48, R = 12, T0 = 12, B = 24; const pw = Math.max(10, w - L - R); const ph = height - T0 - B
  const ys = points.map((p) => p.y); const lo = zeroBase ? 0 : Math.min(...ys, Infinity); const hi = Math.max(...ys, -Infinity)
  const span = hi - lo || Math.max(Math.abs(hi), 1) * 0.2; const pad = zeroBase ? 0 : span * 0.15
  const vmin = zeroBase ? 0 : lo - pad; const vmax = hi + pad
  const { top, ticks } = zeroBase ? niceTicks(vmax) : { top: vmax, ticks: Array.from({ length: 5 }, (_, i) => vmin + ((vmax - vmin) * i) / 4) }
  const x0 = points[0]?.x ?? 0; const x1 = points[points.length - 1]?.x ?? 1
  const X = (x: number) => L + (x1 === x0 ? pw / 2 : ((x - x0) / (x1 - x0)) * pw)
  const Y = (y: number) => T0 + ph - ((y - vmin) / ((zeroBase ? top : vmax) - vmin || 1)) * ph
  const c = color ?? th.color.primary
  const d = points.map((p, i) => (i === 0 ? `M${X(p.x)},${Y(p.y)}` : step ? `H${X(p.x)}V${Y(p.y)}` : `L${X(p.x)},${Y(p.y)}`)).join(' ') + (step && points.length ? `H${L + pw}` : '')
  const area = points.length ? `${d} V${T0 + ph} H${X(points[0].x)} Z` : ''
  const nearest = (clientX: number, el: Element) => { const r = el.getBoundingClientRect(); const px = clientX - r.left; let b = 0; points.forEach((p, i) => { if (Math.abs(X(p.x) - px) < Math.abs(X(points[b].x) - px)) b = i }); return b }
  const labelIdx = points.length <= 8 ? points.map((_, i) => i) : [0, Math.floor(points.length / 3), Math.floor((2 * points.length) / 3), points.length - 1]
  return (
    <div ref={ref} style={{ position: 'relative', height }}>
      {w > 0 && points.length > 0 && <Plot width={w} height={height} role="img" aria-label="Line chart" onMouseMove={(e) => setHover(nearest(e.clientX, e.currentTarget))} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => <g key={t}><line x1={L} x2={L + pw} y1={Y(t)} y2={Y(t)} stroke={th.color.subtle} strokeDasharray="3 4" /><text x={L - 8} y={Y(t)} textAnchor="end" dominantBaseline="middle" fontSize="11" fill={th.color.mutedForeground}>{format(t)}</text></g>)}
        <path d={area} fill={c} opacity=".12" /><path d={d} fill="none" stroke={c} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {points.length <= 40 && points.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={hover === i ? 5 : 3} fill={th.color.card} stroke={c} strokeWidth="2" />)}
        {labelIdx.map((i) => <text key={i} x={Math.min(Math.max(X(points[i].x), L + 14), L + pw - 14)} y={height - 6} textAnchor="middle" fontSize="11" fill={th.color.mutedForeground}>{points[i].label}</text>)}
        {hover != null && <line x1={X(points[hover].x)} x2={X(points[hover].x)} y1={T0} y2={T0 + ph} stroke={th.color.border} />}
      </Plot>}
      {hover != null && points[hover] && <Tip style={{ left: X(points[hover].x), top: Y(points[hover].y) - 10 }}><b>{(full ?? format)(points[hover].y)}</b>{points[hover].label}</Tip>}
    </div>
  )
}

/** Donut with a centre total, hoverable slices and a ranked legend. */
export function Donut({ slices, total, centre, size = 190 }: { slices: { key: string; label: string; value: number; color: string }[]; total: number; centre: ReactNode; size?: number }) {
  const [hover, setHover] = useState<string | null>(null)
  const R = size / 2 - 14; const C = 2 * Math.PI * R; let off = 0
  const cur = slices.find((s) => s.key === hover)
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} style={{ transform: 'rotate(-90deg)' }} role="img" aria-label="Category split">
        {slices.map((s) => { const len = total > 0 ? (s.value / total) * C : 0; const el = <circle key={s.key} cx={size / 2} cy={size / 2} r={R} fill="none" stroke={s.color} strokeWidth={hover === s.key ? 26 : 22}
          strokeDasharray={`${Math.max(len - 2, 0)} ${C}`} strokeDashoffset={-off} onMouseEnter={() => setHover(s.key)} onMouseLeave={() => setHover(null)} style={{ transition: 'stroke-width .12s', cursor: 'default' }}><title>{`${s.label}: ${Math.round((s.value / total) * 100)}%`}</title></circle>; off += len; return el })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 30, pointerEvents: 'none' }}>
        {cur ? <><Axis style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cur.label}</Axis><b style={{ fontVariantNumeric: 'tabular-nums', fontSize: 20 }}>{Math.round((cur.value / total) * 100)}%</b></> : centre}
      </div>
    </div>
  )
}

/** A heat-map style week/day grid cell colour helper for habits. */
export const useNow = () => { const [n, setN] = useState(() => Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), 60000); return () => clearInterval(t) }, []); return n }
export const useStable = <A extends unknown[], R>(fn: (...a: A) => R) => { const r = useRef(fn); r.current = fn; return useCallback((...a: A) => r.current(...a), []) }
