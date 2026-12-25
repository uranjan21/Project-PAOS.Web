/**
 * Groups and People on web. Pure rules are ports of the phone's (mobile/src/modules/money/ui/groups/*
 * and ui/people/logic.ts) so both apps produce identical personal transactions and balances.
 * Each group has a `person_loan` account whose balance is always "my net in the group"; only my own
 * share is booked as an expense.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@ct/shared/lib/supabase'
import { all, newId, now, type Stamped0 } from './data'

const fin = () => supabase.schema('finance')

export type SplitType = 'equal' | 'exact' | 'percent' | 'shares'
export interface Group extends Stamped0 { id: string; name: string; icon: string; color: string; note: string | null; simplify_debts: boolean; archived: boolean; account_id: string; shared: boolean }
export interface Member extends Stamped0 { id: string; group_id: string; name: string; phone: string | null; email: string | null; is_me: boolean; person_account_id: string | null; sort_order: number }
export interface GExpense extends Stamped0 { id: string; group_id: string; description: string; amount_paise: number; occurred_at: number; category_id: string | null; split_type: SplitType; note: string | null; paid_from_account_id: string | null }
export interface Alloc { member_id: string; amount_paise: number }
export interface GPayer extends Stamped0, Alloc { id: string; group_id: string; expense_id: string }
export interface GShare extends Stamped0, Alloc { id: string; group_id: string; expense_id: string; weight: number | null }
export interface GSettlement extends Stamped0 { id: string; group_id: string; from_member_id: string; to_member_id: string; amount_paise: number; occurred_at: number; note: string | null; account_id: string | null }
export interface GLink extends Stamped0 { id: string; group_id: string; transaction_id: string; ref_kind: 'expense' | 'settlement'; ref_id: string }

const q = <T,>(table: string) => () => useQuery({ queryKey: ['fin', table], queryFn: () => all<T>(table) })
export const useGroups = q<Group>('groups')
export const useMembers = q<Member>('group_members')
export const useGExpenses = q<GExpense>('group_expenses')
export const useGPayers = q<GPayer>('group_expense_payers')
export const useGShares = q<GShare>('group_expense_shares')
export const useGSettlements = q<GSettlement>('group_settlements')
export const useGLinks = q<GLink>('group_transaction_links')

// ── Split maths (port of ui/groups/split.ts) ────────────────────────────────────────────────────
export function distribute(total: number, weights: { memberId: string; weight: number }[]): { memberId: string; amountPaise: number }[] {
  const sum = weights.reduce((s, w) => s + w.weight, 0)
  if (sum <= 0) return weights.map((w) => ({ memberId: w.memberId, amountPaise: 0 }))
  const rows = weights.map((w) => ({ memberId: w.memberId, amountPaise: Math.floor((total * w.weight) / sum) }))
  let left = total - rows.reduce((s, r) => s + r.amountPaise, 0)
  for (let i = 0; i < rows.length && left > 0; i++) { if (weights[i].weight <= 0) continue; rows[i].amountPaise += 1; left -= 1 }
  return rows
}
export type SplitEntry = { memberId: string; input: string }
export type SplitOut = { ok: true; rows: { memberId: string; amountPaise: number; weight: number | null }[] } | { ok: false; error: string }
export function resolveSplit(total: number, type: SplitType, entries: SplitEntry[]): SplitOut {
  if (!(total > 0)) return { ok: false, error: 'Enter an amount above zero.' }
  if (entries.length === 0) return { ok: false, error: 'Pick at least one person to split with.' }
  const num = (s: string) => { const n = Number(s.replace(/[,\s%₹]/g, '')); return Number.isFinite(n) && n >= 0 ? n : NaN }
  if (type === 'equal') return { ok: true, rows: distribute(total, entries.map((e) => ({ memberId: e.memberId, weight: 1 }))).map((r) => ({ ...r, weight: null })) }
  const vals = entries.map((e) => num(e.input))
  if (vals.some((v) => Number.isNaN(v))) return { ok: false, error: 'Enter valid numbers.' }
  if (type === 'exact') {
    const rows = entries.map((e, i) => ({ memberId: e.memberId, amountPaise: Math.round(vals[i] * 100), weight: null as number | null }))
    const diff = total - rows.reduce((s, r) => s + r.amountPaise, 0)
    return diff === 0 ? { ok: true, rows } : { ok: false, error: diff > 0 ? `₹${(diff / 100).toFixed(2)} left to assign.` : `₹${(-diff / 100).toFixed(2)} over the total.` }
  }
  if (type === 'percent') {
    const h = vals.map((v) => Math.round(v * 100)); const sum = h.reduce((a, b) => a + b, 0)
    if (sum !== 10000) return { ok: false, error: `Percentages add up to ${(sum / 100).toFixed(2)}, not 100.` }
    return { ok: true, rows: distribute(total, entries.map((e, i) => ({ memberId: e.memberId, weight: h[i] }))).map((r, i) => ({ ...r, weight: vals[i] })) }
  }
  if (vals.every((v) => v <= 0)) return { ok: false, error: 'Give at least one person a share above zero.' }
  return { ok: true, rows: distribute(total, entries.map((e, i) => ({ memberId: e.memberId, weight: Math.round(vals[i] * 100) }))).map((r, i) => ({ ...r, weight: vals[i] })) }
}

// ── Balances (port of ui/groups/balances.ts) ────────────────────────────────────────────────────
export type Debt = { from: string; to: string; amountPaise: number }
export function memberNets(ids: string[], expenses: { payers: Alloc[]; shares: Alloc[] }[], settlements: { from_member_id: string; to_member_id: string; amount_paise: number }[]) {
  const nets = new Map<string, number>(ids.map((i) => [i, 0])); const add = (id: string, v: number) => nets.set(id, (nets.get(id) ?? 0) + v)
  for (const e of expenses) { for (const p of e.payers) add(p.member_id, p.amount_paise); for (const s of e.shares) add(s.member_id, -s.amount_paise) }
  for (const s of settlements) { add(s.from_member_id, s.amount_paise); add(s.to_member_id, -s.amount_paise) }
  return nets
}
export function simplifyDebts(nets: Map<string, number>, order: string[] = [...nets.keys()]): Debt[] {
  const rank = (id: string) => { const i = order.indexOf(id); return i === -1 ? order.length : i }
  const credit = [...nets].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v })); const debit = [...nets].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }))
  const big = (a: { id: string; v: number }, b: { id: string; v: number }) => b.v - a.v || rank(a.id) - rank(b.id); const out: Debt[] = []
  while (credit.length && debit.length) { credit.sort(big); debit.sort(big); const c = credit[0], d = debit[0]; const a = Math.min(c.v, d.v)
    out.push({ from: d.id, to: c.id, amountPaise: a }); c.v -= a; d.v -= a; if (!c.v) credit.shift(); if (!d.v) debit.shift() }
  return out
}

// ── Personal-ledger rules (port of ui/groups/ledger.ts) ─────────────────────────────────────────
export interface GenTx { type: 'expense' | 'transfer'; amountPaise: number; accountId: string; toAccountId: string | null; categoryId: string | null; note: string | null; occurredAt: number }
export const mine = (meId: string, payers: Alloc[], shares: Alloc[]) => ({
  paid: payers.filter((p) => p.member_id === meId).reduce((s, p) => s + p.amount_paise, 0),
  share: shares.filter((p) => p.member_id === meId).reduce((s, p) => s + p.amount_paise, 0),
})
export function expenseTx(e: { groupAccountId: string; description: string; occurredAt: number; categoryId: string | null; paidFromAccountId: string | null; paid: number; share: number }): GenTx[] {
  const note = e.description.trim() || null; const out: GenTx[] = []
  if (e.paid > 0) {
    if (!e.paidFromAccountId) throw new Error('Pick the account you paid from.')
    out.push({ type: 'transfer', amountPaise: e.paid, accountId: e.paidFromAccountId, toAccountId: e.groupAccountId, categoryId: null, note, occurredAt: e.occurredAt })
  }
  if (e.share > 0) {
    if (!e.categoryId) throw new Error('Pick a category for your share.')
    out.push({ type: 'expense', amountPaise: e.share, accountId: e.groupAccountId, toAccountId: null, categoryId: e.categoryId, note, occurredAt: e.occurredAt })
  }
  return out
}
export function settlementTx(s: { groupAccountId: string; myAccountId: string | null; fromIsMe: boolean; toIsMe: boolean; amountPaise: number; occurredAt: number; note: string | null }): GenTx[] {
  if (!s.fromIsMe && !s.toIsMe) return []
  if (!s.myAccountId) throw new Error(s.fromIsMe ? 'Pick the account you paid from.' : 'Pick the account you received it in.')
  return [{ type: 'transfer', amountPaise: s.amountPaise, accountId: s.fromIsMe ? s.myAccountId : s.groupAccountId, toAccountId: s.fromIsMe ? s.groupAccountId : s.myAccountId, categoryId: null, note: s.note?.trim() || null, occurredAt: s.occurredAt }]
}

// ── Writes ──────────────────────────────────────────────────────────────────────────────────────
const stamp = (t: number) => ({ created_at: t, updated_at: t, deleted_at: null })
type Row = { id: string; [column: string]: unknown }
type Insert = (table: string, rows: Row[]) => Promise<void>
/**
 * Saves rows that belong together (an expense, its shares, my transactions). If one step fails, what was already
 * saved is marked deleted, so nothing half-saved counts in a balance and the user can simply try again.
 */
export async function together(work: (ins: Insert) => Promise<void>): Promise<void> {
  const saved: [string, Row[]][] = []
  try {
    await work(async (table, rows) => {
      if (!rows.length) return
      saved.push([table, rows]) // before the answer: a lost connection can hide a save that worked
      const { error } = await fin().from(table).insert(rows); if (error) throw error
    })
  } catch (e) {
    const t = now()
    await Promise.allSettled(saved.map(([table, rows]) => fin().from(table).update({ deleted_at: t, updated_at: t }).in('id', rows.map((r) => r.id))))
    throw e
  }
}
async function genRows(ins: Insert, tx: GenTx[], groupId: string, kind: 'expense' | 'settlement', refId: string, t: number) {
  const txRows = tx.map((g) => ({ id: newId(), type: g.type, amount_paise: g.amountPaise, currency: 'INR', account_id: g.accountId, to_account_id: g.toAccountId, category_id: g.categoryId, note: g.note, description: null, occurred_at: g.occurredAt, installment_no: null, installment_total: null, status: 'confirmed', source: 'group', import_ref: null, recurring_id: null, ...stamp(t) }))
  await ins('transactions', txRows)
  await ins('group_transaction_links', txRows.map((r) => ({ id: newId(), group_id: groupId, transaction_id: r.id, ref_kind: kind, ref_id: refId, ...stamp(t) })))
}
async function dropGenerated(refId: string, t: number, links: GLink[]) {
  const mine = links.filter((l) => l.ref_id === refId)
  if (!mine.length) return
  const ids = mine.map((l) => l.transaction_id)
  const a = await fin().from('transactions').update({ deleted_at: t, updated_at: t }).in('id', ids); if (a.error) throw a.error
  const b = await fin().from('group_transaction_links').update({ deleted_at: t, updated_at: t }).eq('ref_id', refId); if (b.error) throw b.error
}

export function useGroupActions() {
  const qc = useQueryClient(); const refresh = () => qc.invalidateQueries({ queryKey: ['fin'] })
  return {
    async createGroup(name: string, memberNames: string[]) {
      const t = now(); const accountId = newId(); const id = newId()
      await together(async (ins) => {
        await ins('accounts', [{ id: accountId, name: name.trim(), type: 'person_loan', opening_balance_paise: 0, currency: 'INR', archived: false, sort_order: 0, ...stamp(t) }])
        await ins('groups', [{ id, name: name.trim(), icon: 'plane', color: 'sky', note: null, simplify_debts: true, archived: false, account_id: accountId, shared: false, ...stamp(t) }])
        await ins('group_members', [{ id: newId(), group_id: id, name: 'You', is_me: true, sort_order: 0, ...stamp(t) }, ...memberNames.map((n, i) => ({ id: newId(), group_id: id, name: n.trim(), is_me: false, sort_order: i + 1, ...stamp(t) }))])
      })
      await refresh(); return id
    },
    async addExpense(g: Group, me: Member, input: { description: string; amountPaise: number; occurredAt: number; categoryId: string | null; splitType: SplitType; payers: Alloc[]; shares: { memberId: string; amountPaise: number; weight: number | null }[]; paidFromAccountId: string | null }) {
      const t = now(); const id = newId()
      const m = mine(me.id, input.payers, input.shares.map((s) => ({ member_id: s.memberId, amount_paise: s.amountPaise })))
      const gen = expenseTx({ groupAccountId: g.account_id, description: input.description, occurredAt: input.occurredAt, categoryId: input.categoryId, paidFromAccountId: m.paid > 0 ? input.paidFromAccountId : null, paid: m.paid, share: m.share })
      await together(async (ins) => {
        await ins('group_expenses', [{ id, group_id: g.id, description: input.description.trim(), amount_paise: input.amountPaise, occurred_at: input.occurredAt, category_id: input.categoryId, split_type: input.splitType, note: null, paid_from_account_id: m.paid > 0 ? input.paidFromAccountId : null, ...stamp(t) }])
        await ins('group_expense_payers', input.payers.map((p) => ({ id: newId(), group_id: g.id, expense_id: id, member_id: p.member_id, amount_paise: p.amount_paise, ...stamp(t) })))
        await ins('group_expense_shares', input.shares.map((s) => ({ id: newId(), group_id: g.id, expense_id: id, member_id: s.memberId, amount_paise: s.amountPaise, weight: s.weight, ...stamp(t) })))
        await genRows(ins, gen, g.id, 'expense', id, t)
      })
      await refresh()
    },
    async deleteExpense(id: string, links: GLink[]) {
      const t = now(); const patch = { deleted_at: t, updated_at: t }
      // The expense itself goes last: if a step fails it is still on screen, so deleting it again finishes the job.
      await dropGenerated(id, t, links)
      for (const [tb, col] of [['group_expense_payers', 'expense_id'], ['group_expense_shares', 'expense_id'], ['group_expenses', 'id']]) { const r = await fin().from(tb).update(patch).eq(col, id); if (r.error) throw r.error }
      await refresh()
    },
    async addSettlement(g: Group, me: Member, input: { fromId: string; toId: string; amountPaise: number; occurredAt: number; accountId: string | null; note: string | null; fromName: string; toName: string }) {
      const t = now(); const id = newId(); const fromIsMe = input.fromId === me.id; const toIsMe = input.toId === me.id
      const gen = settlementTx({ groupAccountId: g.account_id, myAccountId: fromIsMe || toIsMe ? input.accountId : null, fromIsMe, toIsMe, amountPaise: input.amountPaise, occurredAt: input.occurredAt, note: input.note ?? (fromIsMe ? `Paid ${input.toName} back` : `${input.fromName} paid you back`) })
      await together(async (ins) => {
        await ins('group_settlements', [{ id, group_id: g.id, from_member_id: input.fromId, to_member_id: input.toId, amount_paise: input.amountPaise, occurred_at: input.occurredAt, note: input.note, account_id: fromIsMe || toIsMe ? input.accountId : null, ...stamp(t) }])
        await genRows(ins, gen, g.id, 'settlement', id, t)
      })
      await refresh()
    },
    async deleteSettlement(id: string, links: GLink[]) {
      const t = now(); await dropGenerated(id, t, links)
      const r = await fin().from('group_settlements').update({ deleted_at: t, updated_at: t }).eq('id', id); if (r.error) throw r.error
      await refresh()
    },
    async personMove(personId: string, myAccountId: string, action: 'lend' | 'borrow' | 'gotBack' | 'payBack', amountPaise: number, note: string | null) {
      const t = now(); const out = action === 'lend' || action === 'payBack'
      const label = { lend: 'Lent', borrow: 'Borrowed', gotBack: 'Got paid back', payBack: 'Paid back' }[action]
      await together((ins) => ins('transactions', [{ id: newId(), type: 'transfer', amount_paise: amountPaise, currency: 'INR', account_id: out ? myAccountId : personId, to_account_id: out ? personId : myAccountId, category_id: null, note: note || label, description: null, occurred_at: Date.now(), installment_no: null, installment_total: null, status: 'confirmed', source: 'manual', import_ref: null, recurring_id: null, ...stamp(t) }]))
      await refresh()
    },
  }
}
