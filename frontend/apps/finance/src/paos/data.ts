/**
 * PAOS Finance data layer (web). Reads and writes the SAME Supabase `finance` schema the mobile
 * app syncs to (supabase/migrations/20261220100000_finance_personal_sync.sql in the mobile repo):
 * money is integer paise, timestamps are epoch ms, deletes are `deleted_at` tombstones, and the
 * newest `updated_at` wins. Row-level security limits every query to the signed-in user.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@ct/shared/lib/supabase'
import { stampNow } from '@ct/shared/lib/stamps'

const fin = () => supabase.schema('finance')

// ── Types (mirror mobile/src/modules/money/schema.ts) ───────────────────────────────────────────
export type AccountType = 'bank' | 'credit_card' | 'cash' | 'wallet' | 'person_loan' | 'investment' | 'deposit' | 'loan' | 'other'
export type TxType = 'expense' | 'income' | 'transfer'
export type Kind = 'expense' | 'income'

export interface Stamped0 { created_at: number; updated_at: number; deleted_at: number | null }
interface Stamped { created_at: number; updated_at: number; deleted_at: number | null }
export interface Account extends Stamped {
  id: string; name: string; type: AccountType; opening_balance_paise: number; currency: string
  last4: string | null; archived: boolean; sort_order: number; credit_limit_paise: number | null
  billing_day: number | null; due_day: number | null; note: string | null
}
export interface Category extends Stamped {
  id: string; parent_id: string | null; kind: Kind; name: string; icon: string; color: string
  sort_order: number; hidden: boolean
}
export interface Transaction extends Stamped {
  id: string; type: TxType; amount_paise: number; currency: string; account_id: string
  to_account_id: string | null; category_id: string | null; note: string | null
  description: string | null; occurred_at: number; status: 'pending' | 'confirmed' | 'ignored'
  source: string; import_ref: string | null
}
export interface Budget extends Stamped {
  id: string; category_id: string | null; amount_paise: number; period: 'monthly'
  rollover: boolean; month: string | null; kind: Kind
}
export interface Goal extends Stamped {
  id: string; name: string; icon: string; color: string; target_paise: number
  target_date: number | null; account_id: string | null; note: string | null
  completed_at: number | null; archived: boolean; sort_order: number
}
export interface Tag extends Stamped {
  id: string; name: string; icon: string; color: string; budget_paise: number | null
  start_at: number | null; end_at: number | null; archived: boolean
}
export interface Template extends Stamped {
  id: string; name: string; type: TxType; amount_paise: number | null; account_id: string | null
  to_account_id: string | null; category_id: string | null; note: string | null; tag_ids: string | null; sort_order: number
}
export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly'
export interface Recurring extends Stamped {
  id: string; name: string; type: TxType; amount_paise: number; account_id: string; to_account_id: string | null
  category_id: string | null; note: string | null; frequency: Frequency; interval: number; start_at: number
  next_at: number | null; end_at: number | null; installments_total: number | null; installments_done: number
  auto_post: boolean; active: boolean; remind_days_before: number | null
}
export interface TxTag { transaction_id: string; tag_id: string; deleted_at: number | null }
export interface GoalContribution extends Stamped {
  id: string; goal_id: string; amount_paise: number; occurred_at: number; note: string | null
}

// ── Money ───────────────────────────────────────────────────────────────────────────────────────
export const toPaise = (rupees: number) => Math.round(rupees * 100)
export function formatMoney(paise: number, opts: { signed?: boolean } = {}): string {
  const abs = Math.abs(paise) / 100
  const s = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: abs % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(abs)
  if (paise < 0) return `−${s}`
  return opts.signed && paise > 0 ? `+${s}` : s
}

// ── Ids / stamps ────────────────────────────────────────────────────────────────────────────────
export const newId = () => crypto.randomUUID()
export const now = stampNow

// ── Month helpers ───────────────────────────────────────────────────────────────────────────────
export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
export function monthRange(key: string): { start: number; end: number } {
  const [y, m] = key.split('-').map(Number)
  return { start: new Date(y, m - 1, 1).getTime(), end: new Date(y, m, 1).getTime() }
}
export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number)
  return monthKey(new Date(y, m - 1 + delta, 1))
}
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })
}

/** Why a page can't be shown. A refresh that failed doesn't count: what was loaded stays on screen. */
export const loadError = (qs: { data: unknown; error: unknown }[]) => qs.find((q) => q.error && q.data === undefined)?.error

// ── Queries ─────────────────────────────────────────────────────────────────────────────────────
export async function all<T>(table: string, build?: (q: any) => any): Promise<T[]> {
  // PostgREST caps a response at 1000 rows by default; page through. Pages only line up with a complete order,
  // so every query ends on the primary key; without it rows go missing or show twice once a page is full.
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    let q = fin().from(table).select('*').is('deleted_at', null).range(from, from + 999)
    if (build) q = build(q)
    q = table === 'transaction_tags' ? q.order('transaction_id').order('tag_id') : q.order('id')
    const { data, error } = await q
    if (error) throw error
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < 1000) break
  }
  return out
}

export const useAccountsRaw = () => useQuery({ queryKey: ['fin', 'accounts'], queryFn: () => all<Account>('accounts', (q) => q.order('sort_order').order('name')) })
export const useCategories = () => useQuery({ queryKey: ['fin', 'categories'], queryFn: () => all<Category>('categories', (q) => q.order('sort_order').order('name')) })
export const useBudgets = () => useQuery({ queryKey: ['fin', 'budgets'], queryFn: () => all<Budget>('budgets') })
export const useGoals = () => useQuery({ queryKey: ['fin', 'goals'], queryFn: () => all<Goal>('goals', (q) => q.order('sort_order').order('name')) })
export const useGoalContributions = () => useQuery({ queryKey: ['fin', 'goal_contributions'], queryFn: () => all<GoalContribution>('goal_contributions') })

/** All live, confirmed transactions (balances need the full ledger). */
export const useAllTransactions = () =>
  useQuery({ queryKey: ['fin', 'transactions'], queryFn: () => all<Transaction>('transactions', (q) => q.eq('status', 'confirmed').order('occurred_at', { ascending: false })) })

export type AccountWithBalance = Account & { balance_paise: number }
/** Balance = opening + income − expense − transfers out + transfers in (same rule as mobile). */
export function withBalances(accounts: Account[], txs: Transaction[]): AccountWithBalance[] {
  const move = new Map<string, number>()
  const add = (id: string, v: number) => move.set(id, (move.get(id) ?? 0) + v)
  for (const t of txs) {
    if (t.type === 'income') add(t.account_id, t.amount_paise)
    else if (t.type === 'expense') add(t.account_id, -t.amount_paise)
    else {
      add(t.account_id, -t.amount_paise)
      if (t.to_account_id) add(t.to_account_id, t.amount_paise)
    }
  }
  return accounts.map((a) => ({ ...a, balance_paise: a.opening_balance_paise + (move.get(a.id) ?? 0) }))
}

// ── Mutations (upsert with a fresh updated_at; delete = tombstone) ─────────────────────────────
function useSave<T extends { id: string }>(table: string, key: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (row: Partial<T> & { id?: string }) => {
      const existing = (row as { created_at?: number }).created_at != null // new rows may carry a pre-made id (TxForm), so judge by created_at
      // Always newer than the copy being edited, even if this browser's clock is behind the phone's; the server
      // (a_lww_guard trigger) still ignores the write if the phone saved something newer in the meantime.
      const prev = (row as { updated_at?: number }).updated_at
      const t = Math.max(now(), (prev ?? 0) + 1)
      const payload = { ...row, id: row.id ?? newId(), updated_at: t, ...(existing ? {} : { created_at: t, deleted_at: null }) }
      const { error } = await fin().from(table).upsert(payload, { onConflict: 'user_id,id' })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fin', key] }),
  })
}
function useRemove(table: string, key: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const t = now()
      const { error } = await fin().from(table).update({ deleted_at: t, updated_at: t }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fin', key] }),
  })
}
export const useSaveAccount = () => useSave<Account>('accounts', 'accounts')
export const useDeleteAccount = () => useRemove('accounts', 'accounts')
export const useSaveCategory = () => useSave<Category>('categories', 'categories')
export const useSaveTransaction = () => useSave<Transaction>('transactions', 'transactions')
export const useDeleteTransaction = () => useRemove('transactions', 'transactions')
export const useSaveBudget = () => useSave<Budget>('budgets', 'budgets')
export const useDeleteBudget = () => useRemove('budgets', 'budgets')
export const useSaveGoal = () => useSave<Goal>('goals', 'goals')
export const useDeleteGoal = () => useRemove('goals', 'goals')
export const useSaveContribution = () => useSave<GoalContribution>('goal_contributions', 'goal_contributions')

/** Spend per category id for a month (confirmed expense/income). */
export function sumByCategory(txs: Transaction[], kind: Kind): Map<string, number> {
  const m = new Map<string, number>()
  for (const t of txs) if (t.type === kind && t.category_id) m.set(t.category_id, (m.get(t.category_id) ?? 0) + t.amount_paise)
  return m
}

export const useTags = () => useQuery({ queryKey: ['fin', 'tags'], queryFn: () => all<Tag>('tags', (q) => q.order('name')) })
export const useTemplates = () => useQuery({ queryKey: ['fin', 'templates'], queryFn: () => all<Template>('templates', (q) => q.order('sort_order').order('name')) })
export const useRecurring = () => useQuery({ queryKey: ['fin', 'recurring'], queryFn: () => all<Recurring>('recurring', (q) => q.order('next_at')) })
export const useTxTags = () => useQuery({ queryKey: ['fin', 'transaction_tags'], queryFn: () => all<TxTag>('transaction_tags') })
export const useSaveTag = () => useSave<Tag>('tags', 'tags')
export const useDeleteTag = () => useRemove('tags', 'tags')
export const useSaveTemplate = () => useSave<Template>('templates', 'templates')
export const useDeleteTemplate = () => useRemove('templates', 'templates')
export const useSaveRecurring = () => useSave<Recurring>('recurring', 'recurring')
export const useDeleteRecurring = () => useRemove('recurring', 'recurring')

/** Replace a transaction's tag links (soft-removes the ones no longer picked). */
export function useSetTxTags() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ transactionId, tagIds, existing }: { transactionId: string; tagIds: string[]; existing: TxTag[] }) => {
      const t = now()
      const live = new Set(existing.filter((e) => e.deleted_at == null).map((e) => e.tag_id))
      const rows = [
        ...tagIds.map((tag_id) => ({ transaction_id: transactionId, tag_id, created_at: t, deleted_at: null })),
        ...[...live].filter((id) => !tagIds.includes(id)).map((tag_id) => ({ transaction_id: transactionId, tag_id, created_at: t, deleted_at: t })),
      ]
      if (rows.length === 0) return
      const { error } = await fin().from('transaction_tags').upsert(rows, { onConflict: 'user_id,transaction_id,tag_id' })
      if (error) throw error
      // Bump the transaction so the phone's push/pull notices the link change.
      const { error: e2 } = await fin().from('transactions').update({ updated_at: t }).eq('id', transactionId)
      if (e2) throw e2
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fin'] }),
  })
}

type Schedule = Pick<Recurring, 'start_at' | 'frequency' | 'interval'>
/** The k-th date of a rule, counted from its start as on the phone (lib/schedule.ts): the 31st becomes 28 Feb, then the 31st again. */
function occurrenceAt(r: Schedule, k: number): number {
  const d = new Date(r.start_at); const n = k * Math.max(1, r.interval)
  if (r.frequency === 'daily' || r.frequency === 'weekly') d.setDate(d.getDate() + (r.frequency === 'weekly' ? 7 * n : n))
  else {
    const day = d.getDate()
    d.setDate(1)
    d.setMonth(d.getMonth() + (r.frequency === 'yearly' ? 12 * n : n))
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  }
  return d.getTime()
}
/** The rule's first date after `after`. */
export function nextOccurrence(r: Schedule, after: number): number {
  let k = 0
  while (occurrenceAt(r, k) <= after) k += 1
  return occurrenceAt(r, k)
}

/** Post (or skip) one occurrence of a rule, then move it to the next. */
export function usePostRecurring() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ rule, post }: { rule: Recurring; post: boolean }) => {
      if (rule.next_at == null) return
      const t = now()
      const done = rule.installments_done + (post ? 1 : 0)
      if (post) {
        const total = rule.installments_total
        const name = rule.note?.trim() || rule.name
        // One id per occurrence, the same on the phone: a second click, a retry or the phone posting it too can't
        // record it twice. If it was posted and then deleted, posting brings it back.
        const tx = { id: `${rule.id}-${rule.next_at}`, type: rule.type, amount_paise: rule.amount_paise, currency: 'INR', account_id: rule.account_id,
          to_account_id: rule.to_account_id, category_id: rule.category_id, note: total ? `${name.replace(/\s*\(\d+\/\d+\)$/, '')} (${done}/${total})` : name, description: null,
          occurred_at: rule.next_at, installment_no: total ? done : null,
          installment_total: total, status: 'confirmed', source: 'recurring', import_ref: null,
          recurring_id: rule.id, created_at: t, updated_at: t, deleted_at: null }
        const { error } = await fin().from('transactions').upsert(tx, { onConflict: 'user_id,id', ignoreDuplicates: true })
        if (error) throw error
        const { error: e2 } = await fin().from('transactions').update(tx).eq('id', tx.id).not('deleted_at', 'is', null)
        if (e2) throw e2
      }
      const next = nextOccurrence(rule, rule.next_at)
      const finished = (rule.installments_total != null && done >= rule.installments_total) || (rule.end_at != null && next > rule.end_at)
      // Only while the rule still stands at this occurrence: the phone may have moved it on already.
      const { error } = await fin().from('recurring').update({ installments_done: done, next_at: finished ? null : next, active: finished ? false : rule.active, updated_at: t }).eq('id', rule.id).eq('next_at', rule.next_at)
      if (error) throw error
    },
    // Not awaited after a failure, so the message shows at once.
    onSettled: (_data, error) => { const refetch = qc.invalidateQueries({ queryKey: ['fin'] }); return error ? undefined : refetch },
  })
}

/** Same default category tree as the phone (same ids), only inserting ones that don't exist yet. */
export function useSeedCategories() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { SEED_CATEGORIES } = await import('./seedCategories')
      const t = now()
      const rows = SEED_CATEGORIES.map(([id, parent_id, kind, name, icon, color, sort_order]) => ({ id, parent_id, kind, name, icon, color, sort_order, hidden: false, created_at: t, updated_at: t, deleted_at: null }))
      const { error } = await fin().from('categories').upsert(rows, { onConflict: 'user_id,id', ignoreDuplicates: true })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fin', 'categories'] }),
  })
}

/**
 * What a new expense did to this month's budgets, for the toast after saving (phone `pulse.budgetLine`):
 * the category's own budget first, then its parent's, then the overall one.
 */
export function savedLine(tx: { type: TxType; amount_paise: number; category_id: string | null; occurred_at: number }, budgets: Budget[], cats: Category[], txs: Transaction[]): string {
  const saved = `Saved ${formatMoney(tx.amount_paise)}`
  const month = monthKey(new Date())
  if (tx.type !== 'expense' || monthKey(new Date(tx.occurred_at)) !== month) return saved
  const { start, end } = monthRange(month)
  const inMonth = [...txs.filter((t) => t.type === 'expense' && t.occurred_at >= start && t.occurred_at < end), tx]
  const cat = cats.find((c) => c.id === tx.category_id)
  for (const id of [...(cat ? [cat.id, cat.parent_id] : []), null]) {
    if (id === undefined) continue
    const own = budgets.filter((b) => b.kind === 'expense' && b.category_id === id)
    const b = own.find((x) => x.month === month) ?? own.find((x) => x.month == null)
    if (!b || b.amount_paise <= 0) continue
    const ids = id === null ? null : new Set([id, ...cats.filter((c) => c.parent_id === id).map((c) => c.id)])
    const spent = inMonth.filter((t) => !ids || (t.category_id && ids.has(t.category_id))).reduce((s, t) => s + t.amount_paise, 0)
    const pct = Math.round((spent / b.amount_paise) * 100)
    const which = id === null ? 'this month’s budget' : `${cats.find((c) => c.id === id)?.name ?? 'the category'} budget`
    return `${saved} · ${pct > 100 ? `over your ${which} (${pct}%)` : `${pct}% of ${which} used`}`
  }
  return saved
}
