/** The live line under each area and the badges on Finance pages (phone `core/nav/DrawerContent`). */
import { useAccountsRaw, useAllTransactions, useBudgets, useRecurring, withBalances, monthKey, monthRange } from '@ct/finance/paos/data'
import { useGroups } from '@ct/finance/paos/groups'
import { isDone, isScheduledOn, useHabitLogs, useHabits } from '@ct/finance/paos/health'
import { useTasks } from '@ct/finance/paos/planner'
import { useToday } from '@ct/shared/hooks/useToday'

export interface Badge { text: string; tone?: 'good' | 'danger' }

/** ₹950, ₹12.4k, ₹1.2L, ₹3.4Cr. */
export const compactInr = (paise: number) => {
  const r = Math.abs(paise) / 100
  const short = r >= 1e7 ? `${+(r / 1e7).toFixed(1)}Cr` : r >= 1e5 ? `${+(r / 1e5).toFixed(1)}L` : r >= 1000 ? `${+(r / 1000).toFixed(1)}k` : `${Math.round(r)}`
  return `₹${short}`
}

const dayNumber = (ms: number) => Math.floor(new Date(ms).setHours(0, 0, 0, 0) / 86_400_000)
const dueIn = (at: number) => {
  const d = dayNumber(at) - dayNumber(Date.now())
  return d === 0 ? 'today' : d === 1 ? 'tomorrow' : d > 0 ? `in ${d} days` : `${-d} days ago`
}

export function useNavLive() {
  const today = useToday()
  const accounts = useAccountsRaw().data
  const txs = useAllTransactions().data
  const budgets = useBudgets().data ?? []
  const rules = useRecurring().data ?? []
  const groups = useGroups().data ?? []
  const tasks = useTasks().data ?? []
  const habits = useHabits().data ?? []
  const logs = useHabitLogs().data ?? []

  const month = monthKey(new Date(`${today}T12:00`))
  const { start, end } = monthRange(month)
  const spent = (txs ?? []).filter((t) => t.type === 'expense' && t.occurred_at >= start && t.occurred_at < end).reduce((s, t) => s + t.amount_paise, 0)

  const groupAccounts = new Set(groups.map((g) => g.account_id))
  const people = accounts && txs ? withBalances(accounts, txs).filter((a) => a.type === 'person_loan' && !a.archived) : []
  const net = people.reduce((s, a) => s + a.balance_paise, 0)
  const groupCount = people.filter((a) => groupAccounts.has(a.id)).length
  const overall = budgets.find((b) => b.kind === 'expense' && b.category_id == null && b.month === month) ?? budgets.find((b) => b.kind === 'expense' && b.category_id == null && b.month == null)
  const pct = overall && overall.amount_paise > 0 ? Math.round((spent / overall.amount_paise) * 100) : null
  const bills = rules.filter((r) => r.active && r.next_at != null && r.type !== 'income').sort((a, b) => a.next_at! - b.next_at!)
  const due = bills.filter((r) => r.next_at! <= Date.now()).length
  const next = bills.find((r) => r.next_at! > Date.now())

  const badges: Record<string, Badge | undefined> = {
    people: net !== 0 ? { text: `${net > 0 ? '+' : '−'}${compactInr(net)}`, tone: net > 0 ? 'good' : 'danger' } : undefined,
    groups: groupCount ? { text: String(groupCount) } : undefined,
    plan: pct != null ? { text: `${pct}% used`, tone: pct > 100 ? 'danger' : undefined } : undefined,
    bills: due ? { text: `${due} to confirm`, tone: 'danger' } : next ? { text: `Next ${dueIn(next.next_at!)}` } : undefined,
  }

  const dueTasks = tasks.filter((t) => !t.done_at && !t.parent_id && t.due_date && t.due_date <= today)
  const habitsLeft = habits.filter((h) => !h.archived && isScheduledOn(h, today) && !isDone(logs.find((l) => l.habit_id === h.id && l.date === today)?.count, h.target)).length
  const count = (n: number) => (n ? `${n} today` : '')
  const lines: Record<string, string> = {
    finance: spent > 0 ? `${compactInr(spent)} spent` : '',
    health: count(dueTasks.filter((t) => t.area === 'health').length + habitsLeft),
    career: count(dueTasks.filter((t) => t.area === 'career').length),
    planner: count(dueTasks.filter((t) => !t.area).length),
  }

  return { lines, badges }
}
