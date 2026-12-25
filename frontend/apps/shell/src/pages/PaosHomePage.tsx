/**
 * Home: the web twin of the phone's Home (docs/product/home-and-app-shell.md, section 3).
 * Same sections in the phone's default order, same data from the synced Supabase tables
 * (finance, planner, health), refreshed live by usePaosRealtime:
 *   This month · Finance → Your areas → Up next → Calendar → Quick add → Insight.
 * Area tiles and quick actions show only the areas that are on (Settings › Areas, shared with the phone).
 */
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { toast } from 'sonner'
import { Card, Reveal, RevealChevron, Skeleton } from '@ledgr/ui'
import { Briefcase, CalendarDays, Dumbbell, Flame, HeartPulse, ListChecks, Receipt, Scale, SquareCheck, UserRound, Utensils, Wallet } from '@ct/shared/icons'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { IconButton } from '@ledgr/ui'
import { useEnabledAreas } from '@ct/shared/hooks/useEnabledAreas'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { formatMoney, monthKey, monthRange, useAllTransactions, useBudgets, useRecurring, useAccountsRaw, withBalances } from '@ct/finance/paos/data'
import { addDays, byDue, dueLabel, dueSummary, isOverdue, todayKey, usePlannerActions, useTasks } from '@ct/finance/paos/planner'
import { useAdd, type AddKind } from '@ct/finance/paos/add'
import { isDone, isScheduledOn, startOfWeek, useHabitLogs, useHabits, usePlans, useSchedule, useSessions } from '@ct/finance/paos/health'
import { usePaosRealtime } from '@ct/finance/paos/realtime'
import { Amount, Check, KpiStrip, KpiTile, Muted, PageGrid, Panel } from '@ct/finance/paos/ui'
import { Landscape, Scene, SERIF } from '@ct/finance/paos/scene'
import { errorText } from '@ct/shared/lib/utils'

type AreaId = 'money' | 'health' | 'career' | 'planner'
const AREAS: { id: AreaId; label: string; to: string; icon: typeof Wallet }[] = [
  { id: 'money', label: 'Finance', to: '/app/finance', icon: Wallet },
  { id: 'health', label: 'Health', to: '/app/health', icon: HeartPulse },
  { id: 'career', label: 'Career', to: '/app/career', icon: Briefcase },
  { id: 'planner', label: 'Workspace', to: '/app/workspace', icon: ListChecks },
]
const QUICK: { label: string; kind?: AddKind; to?: string; icon: typeof Wallet; area: AreaId }[] = [
  { label: 'Expense', kind: 'expense', icon: Receipt, area: 'money' },
  { label: 'Task', kind: 'task', icon: SquareCheck, area: 'planner' },
  { label: 'Habit', kind: 'habit', icon: Flame, area: 'health' },
  { label: 'Workout', to: '/app/health/workouts', icon: Dumbbell, area: 'health' },
  { label: 'Meal', kind: 'meal', icon: Utensils, area: 'health' },
  { label: 'Weight', kind: 'weight', icon: Scale, area: 'health' },
]

const Page = styled(PageGrid)`@media (max-width:767px){padding:0 ${({ theme }) => theme.spacing[1]};}`
const HelloRow = styled.div`position:relative;display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};min-height:76px;overflow:hidden;`
const AvatarBubble = styled.div`
  position:relative;z-index:1;flex-shrink:0;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;
  background:${({ theme }) => theme.color.primaryDeep};background-image:${({ theme }) => theme.gradient.hero};
  border:2px solid ${({ theme }) => theme.color.card};color:${({ theme }) => theme.color.heroForeground};font-family:${SERIF};font-weight:600;font-size:1.75rem;
`
const HelloText = styled.div`position:relative;z-index:1;min-width:0;display:flex;flex-direction:column;`
const Word = styled.span`font-size:${({ theme }) => theme.typography.fontSize.lg};color:${({ theme }) => theme.color.foreground};`
const Name = styled.h1`margin:0;font-family:${SERIF};font-size:1.875rem;line-height:1.15;font-weight:700;color:${({ theme }) => theme.color.primaryText};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`
const Tiles = styled.div`display:grid;gap:${({ theme }) => theme.spacing[2]};grid-template-columns:repeat(2,1fr);@media (min-width:768px) and (max-width:1099px){grid-template-columns:repeat(4,1fr);}`
/** Right-hand column of the desktop dashboard: areas + quick add stacked. */
const SideCol = styled.div`grid-column:span 3;min-width:0;display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[4]};@media (max-width:1099px){grid-column:span 2;}@media (max-width:767px){grid-column:auto;}`
const Tile = styled(Link)`
  position:relative;overflow:hidden;display:flex;min-height:72px;padding:${({ theme }) => theme.spacing[3]};border-radius:${({ theme }) => theme.radii.lg};
  background:${({ theme }) => theme.color.primaryDeep};background-image:${({ theme }) => theme.gradient.hero};color:${({ theme }) => theme.color.heroForeground};
  text-decoration:none;font-weight:600;font-size:1rem;
  svg{position:absolute;right:10px;bottom:10px;opacity:.4;}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
`
const TextLink = styled(Link)`font-size:${({ theme }) => theme.typography.fontSize.base};font-weight:500;color:${({ theme }) => theme.color.primaryText};text-decoration:none;&:hover{text-decoration:underline;}@media (pointer:coarse),(max-width:767px){display:inline-flex;align-items:center;min-height:44px;}`
const Item = styled.div`
  display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};padding:${({ theme }) => theme.spacing[3]} 0;
  border-bottom:1px solid ${({ theme }) => theme.color.border};&:last-child{border-bottom:0;}
  a.main{color:inherit;text-decoration:none;flex:1;min-width:0;display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};}
  .txt{flex:1;min-width:0;display:flex;flex-direction:column;}
  .ico{width:46px;height:46px;display:grid;place-items:center;flex-shrink:0;}
`
const CalCard = styled.div`background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.xl};padding:${({ theme }) => theme.spacing[3]};display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[2]};grid-column:span 4;min-width:0;align-self:start;@media (max-width:1099px){grid-column:span 1;}@media (max-width:767px){grid-column:auto;}`
const Days = styled.div`display:grid;grid-template-columns:repeat(7,1fr);text-align:center;`
const Day = styled.button<{ $on?: boolean; $today?: boolean }>`
  display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 0;border:0;border-radius:${({ theme }) => theme.radii.lg};cursor:pointer;font:inherit;
  background:${({ theme, $on }) => ($on ? theme.color.primaryDeep : 'transparent')};background-image:${({ theme, $on }) => ($on ? theme.gradient.hero : 'none')};
  color:${({ theme, $on, $today }) => ($on ? theme.color.heroForeground : $today ? theme.color.primaryText : theme.color.foreground)};
  small{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:${({ theme, $on }) => ($on ? theme.color.heroMuted : theme.color.mutedForeground)};}
  b{font-size:${({ theme }) => theme.typography.fontSize.lg};font-weight:600;font-variant-numeric:tabular-nums;}
  i{width:5px;height:5px;border-radius:50%;background:${({ theme, $on }) => ($on ? theme.color.accent : theme.color.primary)};}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
`
const CalFoot = styled.div`display:flex;align-items:center;border-top:1px solid ${({ theme }) => theme.color.border};padding-top:${({ theme }) => theme.spacing[2]};font-weight:500;
  > div{flex:1;display:flex;align-items:center;gap:8px;} > a{flex:1;display:flex;align-items:center;justify-content:flex-end;gap:8px;color:inherit;text-decoration:none;border-left:1px solid ${({ theme }) => theme.color.border};min-height:44px;}`
const Bare = styled.button`border:0;background:none;cursor:pointer;color:${({ theme }) => theme.color.foreground};display:inline-flex;align-items:center;gap:6px;font:inherit;font-weight:600;padding:2px;border-radius:6px;&:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};}`
const QuickGrid = styled.div`display:grid;grid-template-columns:repeat(3,1fr);gap:${({ theme }) => theme.spacing[3]} ${({ theme }) => theme.spacing[2]};@media (min-width:768px) and (max-width:1099px){grid-template-columns:repeat(6,1fr);}`
const QuickTile = styled.button`
  all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;color:${({ theme }) => theme.color.foreground};text-decoration:none;font-size:${({ theme }) => theme.typography.fontSize.xs};font-weight:500;
  span{width:46px;height:46px;display:grid;place-items:center;border-radius:${({ theme }) => theme.radii.lg};background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};color:${({ theme }) => theme.color.accentText};}
  &:focus-visible span{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
`
const Insight = styled(Link)`display:block;padding:${({ theme }) => theme.spacing[4]};border-radius:${({ theme }) => theme.radii.lg};background:${({ theme }) => theme.color.sage};color:${({ theme }) => theme.color.sageText};text-decoration:none;font-weight:500;`

const WK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const wdOf = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getDay() }

interface Agenda { key: string; date: string; time: string | null; area: AreaId; title: string; detail: string; amount?: number; to: string; task?: string }

export function PaosHomePage() {
  usePaosRealtime()
  const user = useAuthStore((s) => s.user)
  const enabled = useEnabledAreas()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const hour = new Date().getHours()
  const first = (user?.name ?? '').trim().split(/\s+/)[0] || null

  const txs = useAllTransactions(); const budgets = useBudgets(); const recurring = useRecurring()
  const tasks = useTasks(); const plans = usePlans(); const schedule = useSchedule(); const sessions = useSessions()
  const habits = useHabits(); const logs = useHabitLogs()
  const { setDone } = usePlannerActions(); const accounts = useAccountsRaw(); const nav = useNavigate(); const add = useAdd()

  const month = monthKey(new Date())
  const fin = useMemo(() => {
    const { start, end } = monthRange(month)
    const m = (txs.data ?? []).filter((t) => t.occurred_at >= start && t.occurred_at < end)
    const expense = m.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount_paise, 0)
    const income = m.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount_paise, 0)
    const limit = (budgets.data ?? []).find((b) => b.kind === 'expense' && b.category_id == null && (b.month === month || b.month == null))?.amount_paise ?? 0
    return { expense, income, limit, pct: limit > 0 ? Math.round((expense / limit) * 100) : null }
  }, [txs.data, budgets.data, month])

  const agenda = useMemo<Agenda[]>(() => {
    const out: Agenda[] = []
    for (const t of (tasks.data ?? []).filter((x) => !x.done_at && !x.parent_id && x.due_date).sort(byDue))
      out.push({ key: `t${t.id}`, date: t.due_date!, time: t.due_time, area: 'planner', title: t.title, detail: `Workspace · ${isOverdue(t, today) ? 'Late' : dueLabel(t, today)}`, to: '/app/workspace/tasks', task: t.id })
    for (const r of (recurring.data ?? []).filter((x) => x.active && x.next_at && x.type !== 'income')) {
      const d = new Date(r.next_at!); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (k > addDays(today, 14)) continue
      out.push({ key: `r${r.id}`, date: k, time: null, area: 'money', title: r.name, detail: `Finance · ${k < today ? 'Late' : k === today ? 'Due today' : k === addDays(today, 1) ? 'Due tomorrow' : `Due ${k.slice(5)}`}`, amount: r.amount_paise, to: '/app/finance/bills' })
    }
    const planName = new Map((plans.data ?? []).map((p) => [p.id, p.name]))
    for (let i = 0; i < 7; i++) {
      const k = addDays(today, i)
      for (const s of (schedule.data ?? []).filter((x) => x.weekday === wdOf(k)))
        out.push({ key: `w${s.id}${k}`, date: k, time: s.time, area: 'health', title: planName.get(s.plan_id) ?? 'Workout', detail: `Health · ${i === 0 ? 'Today' : k === addDays(today, 1) ? 'Tomorrow' : k.slice(5)}`, to: '/app/health/workouts' })
    }
    const counts = new Map((logs.data ?? []).map((l) => [`${l.habit_id}|${l.date}`, l.count]))
    for (const h of (habits.data ?? []).filter((x) => !x.archived))
      for (let i = 0; i < 7; i++) {
        const k = addDays(today, i)
        if (isScheduledOn(h, k) && !(i === 0 && isDone(counts.get(`${h.id}|${k}`), h.target)))
          out.push({ key: `h${h.id}${k}`, date: k, time: h.remind_time, area: 'health', title: h.name, detail: `Health · ${i === 0 ? 'Today' : k.slice(5)}`, to: '/app/health/habits' })
      }
    return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99'))
  }, [tasks.data, recurring.data, plans.data, schedule.data, habits.data, logs.data, today])

  const dayItems = agenda.filter((i) => (day === today ? i.date <= today : i.date === day))
  const shown = day === today ? dayItems.slice(0, 3) : dayItems.slice(0, 5)
  const weekStart = startOfWeek(day)
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const monthLabel = new Date(day + 'T00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

  // Insight: budget share + whether workouts/habits keep pace this week (same idea as the phone's InsightCard).
  const healthPace = useMemo(() => {
    const ws = startOfWeek(today); const elapsed = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((k) => k < today)
    const wantW = elapsed.reduce((n, k) => n + (schedule.data ?? []).filter((s) => s.weekday === wdOf(k)).length, 0)
    const doneW = (sessions.data ?? []).filter((s) => s.ended_at && new Date(s.started_at).getTime() >= new Date(ws + 'T00:00').getTime()).length
    const hs = (habits.data ?? []).filter((h) => !h.archived)
    const c = new Map((logs.data ?? []).map((l) => [`${l.habit_id}|${l.date}`, l.count]))
    let wantH = 0, doneH = 0
    for (const h of hs) for (const k of elapsed) if (isScheduledOn(h, k)) { wantH++; if (isDone(c.get(`${h.id}|${k}`), h.target)) doneH++ }
    if (wantW + wantH === 0) return null
    return doneW + doneH >= Math.ceil((wantW + wantH) * 0.6)
  }, [schedule.data, sessions.data, habits.data, logs.data, today])
  const insight = (() => {
    const b = fin.pct
    if (b === null && healthPace === null) return null
    const good = (b === null || b <= 100) && healthPace !== false
    const budget = b === null ? null : b <= 100 ? `You're ${b}% on your monthly budget` : `You're ${b - 100}% over your monthly budget`
    const health = healthPace === null ? null : healthPace ? 'on track with your health goals' : 'a little behind on your health goals'
    const lead = good ? 'Keep the momentum.' : 'Easy does it.'
    return budget && health ? `${lead} ${budget} and ${health}.` : budget ? `${lead} ${budget}.` : `${lead} You're ${health}.`
  })()

  const sub = hour < 12 ? 'A focused day ahead.' : hour < 17 ? 'Keep the momentum going.' : 'Wind down and look back.'
  const word = hour < 12 ? 'Good morning,' : hour < 17 ? 'Good afternoon,' : 'Good evening,'

  const hint = (a: AreaId) => AREAS.find((x) => x.id === a)!
  const due = useMemo(() => dueSummary(tasks.data ?? [], today), [tasks.data, today])
  const dueNow = due.dueToday.length; const lateCount = due.overdue.length
  const initial = first ? first.charAt(0).toUpperCase() : null
  const complete = async (id: string) => {
    const t = (tasks.data ?? []).find((x) => x.id === id); if (!t) return
    try { await setDone({ task: t, doneNow: true }) } catch (e) { toast.error(errorText(e)) }
  }
  const [monthOpen, setMonthOpen] = useState(false)
  const monthStart = new Date(day.slice(0, 7) + '-01T00:00')
  const gridDays = (() => {
    const lead = (monthStart.getDay() + 6) % 7
    const n = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate()
    const cells: (string | null)[] = Array(lead).fill(null)
    for (let d = 1; d <= n; d++) cells.push(`${day.slice(0, 7)}-${String(d).padStart(2, '0')}`)
    while (cells.length % 7) cells.push(null)
    return cells
  })()
  const shiftMonthBy = (n: number) => { const d = new Date(monthStart.getFullYear(), monthStart.getMonth() + n, 1); setDay(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`) }
  const busy = (k: string) => agenda.some((a) => (k === today ? a.date <= today : a.date === k))
  const cell = (k: string, name: boolean) => (
    <Day key={k} $on={k === day} $today={k === today} onClick={() => { setDay(k); setMonthOpen(false) }} aria-pressed={k === day} aria-label={`${k}${k === today ? ', today' : ''}${busy(k) ? ', has plans' : ''}`}>
      {name && <small>{WK[(new Date(k + 'T00:00').getDay() + 6) % 7]}</small>}<b>{Number(k.slice(8))}</b>{busy(k) ? <i /> : <span style={{ height: 5 }} />}
    </Day>
  )

  return (
    <Page>
      <HelloRow>
        <Landscape />
        <AvatarBubble aria-hidden>{initial ?? <UserRound size={30} strokeWidth={1.7} />}</AvatarBubble>
        <HelloText>
          <Word>{first ? `${word}` : word.replace(',', '')}</Word>
          {first && <Name>{first}</Name>}
          <Muted>{sub}</Muted>
        </HelloText>
      </HelloRow>

      <KpiStrip>
        <KpiTile label="Spent this month" value={formatMoney(fin.expense)} sub={fin.limit > 0 ? `${fin.pct}% of ${formatMoney(fin.limit)}` : (txs.data ?? []).length === 0 ? 'Nothing logged yet' : 'No monthly budget yet'} progress={fin.limit > 0 ? fin.expense / fin.limit : undefined} over={fin.limit > 0 && fin.expense > fin.limit} onClick={() => nav('/app/finance')} />
        <KpiTile label="Income" value={formatMoney(fin.income)} sub="this month" onClick={() => nav('/app/finance')} />
        <KpiTile label="Net" value={formatMoney(fin.income - fin.expense, { signed: true })} tone={fin.income - fin.expense < 0 ? 'neg' : 'pos'} sub="Income − spent" onClick={() => nav('/app/finance')} />
        <KpiTile label="Net worth" value={formatMoney(withBalances(accounts.data ?? [], txs.data ?? []).filter((a) => !a.archived).reduce((n, a) => n + a.balance_paise, 0))} sub="all accounts" onClick={() => nav('/app/finance/accounts')} />
        <KpiTile label="Due today" value={String(dueNow)} tone={lateCount > 0 ? 'neg' : undefined} sub={lateCount > 0 ? `${lateCount} overdue` : dueNow === 0 ? 'All clear' : 'tasks'} onClick={() => nav('/app/workspace')} />
      </KpiStrip>

      <Panel span={5} title={<>{day === today ? 'Up Next' : new Date(day + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</>} actions={<TextLink to="/app/workspace" onClick={(e) => { if (day !== today) { e.preventDefault(); setDay(today) } }}>{day === today ? 'See all ›' : 'Today ›'}</TextLink>}>
        {tasks.isLoading ? <Skeleton /> : shown.length === 0 ? <Card variant="flat" size="md"><Muted>{day === today ? 'Nothing else today.' : 'Nothing planned.'}</Muted></Card> : shown.map((i) => {
          const A = hint(i.area).icon; const late = i.detail.includes('Late')
          return (
            <Item key={i.key}>
              <Link className="main" to={i.to}>
                <span className="ico"><A size={22} strokeWidth={1.75} color={i.area === 'money' ? 'var(--accent-text)' : undefined} /></span>
                <span className="txt"><b style={{ fontSize: '1rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.title}</b><Muted style={late ? { color: 'var(--destructive)' } : undefined}>{i.detail}</Muted></span>
                {i.amount != null && <Amount style={{ fontWeight: 600 }}>{formatMoney(i.amount)}</Amount>}
                {i.time && i.amount == null && <span style={{ fontVariantNumeric: 'tabular-nums' }}>{i.time}</span>}
              </Link>
              {i.task ? <Check checked={false} aria-label={`Complete ${i.title}`} onChange={() => complete(i.task!)} /> : <ChevronRight size={18} aria-hidden />}
            </Item>
          )
        })}
      </Panel>

      <CalCard>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
          <Bare onClick={() => setMonthOpen((o) => !o)} aria-label={monthOpen ? 'Close month' : 'Open month'}>{monthLabel}<RevealChevron open={monthOpen} /></Bare>
          <div style={{ display: 'flex', gap: 12 }}>
            <Bare aria-label={monthOpen ? 'Previous month' : 'Previous week'} onClick={() => (monthOpen ? shiftMonthBy(-1) : setDay(addDays(day, -7)))}><ChevronLeft size={20} /></Bare>
            <Bare aria-label={monthOpen ? 'Next month' : 'Next week'} onClick={() => (monthOpen ? shiftMonthBy(1) : setDay(addDays(day, 7)))}><ChevronRight size={20} /></Bare>
          </div>
        </div>
        <div>
          <Reveal open={!monthOpen}><Days>{week.map((k) => cell(k, true))}</Days></Reveal>
          <Reveal open={monthOpen}><Days style={{ rowGap: 2 }}>{gridDays.map((k, i) => (k ? cell(k, false) : <span key={`p${i}`} />))}</Days></Reveal>
        </div>
        <CalFoot>
          <div><CalendarDays size={20} color="var(--accent-text)" strokeWidth={1.6} />{dayItems.length} {day === today ? 'today' : 'planned'}</div>
          <Link to="/app/workspace"><ListChecks size={18} />View agenda<ChevronRight size={16} /></Link>
        </CalFoot>
      </CalCard>

      <SideCol>
        <Panel title="Your areas"><Tiles>{AREAS.filter((a) => enabled.includes(a.id)).map((a) => <Tile key={a.id} to={a.to} aria-label={`Open ${a.label}`}>{a.label}<a.icon size={30} strokeWidth={1.5} /></Tile>)}</Tiles></Panel>
        <Panel title="Quick add" actions={<IconButton aria-label="All quick actions" onClick={() => add.open()}><Plus size={18} /></IconButton>}>
          <QuickGrid>{QUICK.filter((q) => enabled.includes(q.area)).map((q) => <QuickTile key={q.label} type="button" aria-label={q.kind ? `Add ${q.label.toLowerCase()}` : `Open ${q.label.toLowerCase()}`} onClick={() => (q.kind ? add.open(q.kind) : nav(q.to!))}><span><q.icon size={20} strokeWidth={1.75} /></span>{q.label}</QuickTile>)}</QuickGrid>
        </Panel>
      </SideCol>

      {insight && <Insight to="/app/finance">{insight}</Insight>}

      <Scene kind="meadow" height={110} />
    </Page>
  )
}
