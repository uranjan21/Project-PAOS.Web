/**
 * Every web write against a real database: what the forms send must fit the server's columns, rules and guard.
 * Runs only with a local test backend (supabase/local in the mobile repo):
 * VITE_SUPABASE_URL=http://127.0.0.1:54399 VITE_SUPABASE_PUBLISHABLE_KEY=local vitest run live
 */
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { supabase } from '@ct/shared/lib/supabase'
import { loadShared, saveShared } from '@ct/shared/lib/sharedSettings'
import * as F from './data'
import { useCareerActions, type CareerTable } from './career'
import { useGroupActions, type Group, type Member } from './groups'
import { useHabitLogs, useHealthActions, type HabitLog } from './health'
import { todayKey, usePlannerActions, useTasks, type Task } from './planner'

// Only ever a database on this computer.
const url = (import.meta as unknown as { env: Record<string, string | undefined> }).env.VITE_SUPABASE_URL
const backend = url?.startsWith('http://127.0.0.1:') ? url : undefined

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
const run = <T,>(hook: () => T): T => renderHook(hook, { wrapper }).result.current
type Row = Record<string, unknown> & { id: string; deleted_at: number | null; updated_at: number }
const rows = async (schema: string, table: string): Promise<Row[]> => {
  const { data, error } = await supabase.schema(schema as 'public').from(table).select('*')
  if (error) throw error
  return data as Row[]
}
const live = async (schema: string, table: string) => (await rows(schema, table)).filter((r) => r.deleted_at == null)
const T = Date.now()
const down = (on: boolean) => fetch(`${backend}/__ctl/down`, { method: 'POST', body: JSON.stringify({ on }) })

describe.skipIf(!backend)('web writes reach a real database', () => {
  beforeAll(async () => {
    const email = `web${T}@example.test`; const password = 'local-test-pw'
    await fetch(`${backend}/__ctl/user`, { method: 'POST', body: JSON.stringify({ email, password }) })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  })

  afterEach(() => down(false))

  it('finance: create, edit, delete, paise exact', async () => {
    await run(F.useSeedCategories).mutateAsync()
    const cat = (await live('finance', 'categories')).find((c) => c.kind === 'expense')!
    for (const type of ['bank', 'credit_card', 'cash', 'wallet', 'person_loan', 'investment', 'deposit', 'loan', 'other']) {
      await run(F.useSaveAccount).mutateAsync({ id: type, name: type, type, opening_balance_paise: 1, currency: 'INR', archived: false, sort_order: 0 } as never)
    }
    const tx = { id: 't1', type: 'expense', amount_paise: 1234567, currency: 'INR', account_id: 'bank', to_account_id: null, category_id: cat.id, note: 'नाश्ता "x", y', description: null, occurred_at: T, installment_no: null, installment_total: null, status: 'confirmed', source: 'manual', import_ref: null, recurring_id: null }
    await run(F.useSaveTransaction).mutateAsync(tx as never)
    const [saved] = await live('finance', 'transactions')
    expect(saved).toMatchObject({ amount_paise: 1234567, note: 'नाश्ता "x", y', occurred_at: T })
    await run(F.useSaveTransaction).mutateAsync({ ...saved, amount_paise: 99 } as never)
    expect((await live('finance', 'transactions'))[0]).toMatchObject({ amount_paise: 99, created_at: saved.created_at })

    await run(F.useSaveTag).mutateAsync({ id: 'g1', name: 'Trip', color: 'teal' } as never)
    await run(F.useSetTxTags).mutateAsync({ transactionId: 't1', tagIds: ['g1'], existing: [] })
    expect((await supabase.schema('finance').from('transaction_tags').select('*').is('deleted_at', null)).data).toHaveLength(1)
    await run(F.useSetTxTags).mutateAsync({ transactionId: 't1', tagIds: [], existing: [{ transaction_id: 't1', tag_id: 'g1', deleted_at: null }] })
    expect((await supabase.schema('finance').from('transaction_tags').select('*').is('deleted_at', null)).data).toHaveLength(0)

    await run(F.useDeleteTransaction).mutateAsync('t1')
    expect(await live('finance', 'transactions')).toHaveLength(0)
    expect(await rows('finance', 'transactions')).toHaveLength(1) // a tombstone, so the phone hears about it
  })

  it('finance: a recurring payment posted twice is recorded once, and comes back if it was deleted', async () => {
    const start = new Date(2027, 0, 31, 9).getTime()
    await run(F.useSaveRecurring).mutateAsync({ id: 'r1', name: 'Rent', type: 'expense', amount_paise: 100, account_id: 'bank', to_account_id: null, category_id: null, note: null, frequency: 'monthly', interval: 1, start_at: start, end_at: null, next_at: start, auto_post: false, active: true, installments_total: null, installments_done: 0 } as never)
    const [rule] = (await live('finance', 'recurring')) as unknown as F.Recurring[]
    const post = () => run(F.usePostRecurring).mutateAsync({ rule, post: true })
    await Promise.all([post(), post()])
    expect(await live('finance', 'transactions')).toHaveLength(1)
    expect((await live('finance', 'recurring'))[0].next_at).toBe(new Date(2027, 1, 28, 9).getTime())
    await run(F.useDeleteTransaction).mutateAsync(`r1-${start}`)
    await post()
    expect(await live('finance', 'transactions')).toHaveLength(1)
    await run(F.useDeleteTransaction).mutateAsync(`r1-${start}`)
  })

  it('groups: expense and settlement book my side, deleting takes it back', async () => {
    const g = () => run(useGroupActions)
    const id = await g().createGroup('Goa', ['Ravi'])
    const group = (await live('finance', 'groups'))[0] as unknown as Group
    const members = (await live('finance', 'group_members')) as unknown as Member[]
    const me = members.find((m) => m.is_me)!; const ravi = members.find((m) => !m.is_me)!
    expect(group.id).toBe(id)
    await g().addExpense(group, me, { description: 'Hotel', amountPaise: 1001, occurredAt: T, categoryId: (await live('finance', 'categories')).find((c) => c.kind === 'expense')!.id, splitType: 'equal', paidFromAccountId: 'bank', payers: [{ member_id: me.id, amount_paise: 1001 }], shares: [{ memberId: me.id, amountPaise: 501, weight: null }, { memberId: ravi.id, amountPaise: 500, weight: null }] })
    const booked = await live('finance', 'transactions')
    expect(booked.length).toBeGreaterThan(0)
    expect(await live('finance', 'group_transaction_links')).toHaveLength(booked.length)
    await g().addSettlement(group, me, { fromId: ravi.id, toId: me.id, amountPaise: 500, occurredAt: T, accountId: 'bank', note: null, fromName: 'Ravi', toName: 'You' })
    const links = (await live('finance', 'group_transaction_links')) as never[]
    await g().deleteExpense(((await live('finance', 'group_expenses'))[0]).id, links)
    await g().deleteSettlement(((await live('finance', 'group_settlements'))[0]).id, links)
    for (const t of ['group_expenses', 'group_expense_payers', 'group_expense_shares', 'group_settlements', 'group_transaction_links', 'transactions']) expect(await live('finance', t), t).toHaveLength(0)
  })

  it('health: every table', async () => {
    const h = run(useHealthActions)
    await h.saveExercise({ name: 'Squat' }); const ex = (await live('health', 'exercises'))[0].id
    await h.savePlan({ name: 'Legs' }); const plan = (await live('health', 'workout_plans'))[0].id
    await h.savePlanItem({ plan_id: plan, exercise_id: ex, weight_kg: 62.5 })
    await h.setSchedule({ weekday: 1, plan_id: plan, time: '07:00', existing: [] })
    await h.saveSession({ name: 'Legs', started_at: T }); const s = (await live('health', 'workout_sessions'))[0].id
    await h.saveSet({ session_id: s, exercise_id: ex, reps: 5, weight_kg: 62.5 })
    await h.saveFood({ name: 'Dal', kcal: 120.5 }); await h.saveMeal({ date: '2026-12-22', name: 'Dal', kcal: 120.5 })
    await h.saveHabit({ name: 'Water', target: 8 }); const habit = (await live('health', 'habits'))[0].id
    await Promise.all([1, 2, 3].map((count) => h.setHabitCount({ habit_id: habit, date: '2026-12-22', count, existing: undefined })))
    expect(await rows('health', 'habit_logs')).toEqual([expect.objectContaining({ count: 3, deleted_at: null })])
    await h.saveBody({ date: '2026-12-22', kind: 'weight', value: 71.4 })
    expect((await live('health', 'body_metrics'))[0].value).toBe(71.4)
    await h.deleteSession(s); await h.deletePlan(plan); await h.deleteHabit(habit)
    for (const t of ['workout_sessions', 'workout_sets', 'workout_plans', 'workout_plan_items', 'workout_schedule', 'habits', 'habit_logs']) expect(await live('health', t), t).toHaveLength(0)
  })

  it('career: every table', async () => {
    const c = run(useCareerActions)
    const forms: [CareerTable, Record<string, unknown>][] = [
      ['career_profile', { full_name: 'Web Tester', headline: null }],
      ['experiences', { company: 'A', role: 'Dev', employment_type: 'full_time', start_date: '2020-01-01', sort_order: 0 }],
      ['compensation', { effective_date: '2024-04-01', reason: 'hike', fixed_paise: 100000000, variable_paise: 0, stock_paise: 0, one_time_paise: 0 }],
      ['education', { institution: 'U', sort_order: 0 }], ['skills', { name: 'TS', level: 4, sort_order: 0 }], ['certifications', { name: 'C' }],
      ['career_projects', { name: 'P', sort_order: 0 }], ['achievements', { title: 'A' }], ['learnings', { title: 'L', kind: 'course', status: 'planned', progress: 0 }],
    ]
    for (const [table, row] of forms) {
      await c.save(table, row)
      const [r] = await live('career', table)
      expect(r, table).toMatchObject(row)
      await c.save(table, { ...r })
      await c.remove(table, r.id)
      expect(await live('career', table), table).toHaveLength(0)
    }
  })

  it('workspace: links, repeat, delete', async () => {
    const p = run(usePlannerActions)
    await p.saveGoal({ name: 'Fit' }); const goal = (await live('planner', 'goals'))[0].id
    await p.saveProject({ name: 'Run', goal_id: goal }); const project = (await live('planner', 'projects'))[0].id
    await p.saveMilestone({ name: '5k', goal_id: goal }); const milestone = (await live('planner', 'milestones'))[0].id
    await p.saveTask({ title: 'Jog', repeat: 'daily', due_date: '2026-12-22', project_id: project, goal_id: goal, milestone_id: milestone, area: 'health' })
    const [task] = (await live('planner', 'tasks')) as unknown as Task[]
    await p.setDone({ task, doneNow: true })
    const tasks = await live('planner', 'tasks')
    expect(tasks).toHaveLength(2)
    expect(tasks.filter((t) => t.done_at === null)).toHaveLength(1)
    await p.deleteGoal(goal)
    expect((await live('planner', 'tasks')).every((t) => t.goal_id === null && t.milestone_id === null)).toBe(true)
    await p.deleteProject({ id: project, keepTasks: false })
    for (const t of ['goals', 'projects', 'milestones', 'tasks']) expect(await live('planner', t), t).toHaveLength(0)
  })

  it('ticking a repeating task: subtasks follow, one next occurrence, and undo takes it back', async () => {
    const p = run(usePlannerActions)
    await p.saveTask({ id: 'rep', title: 'Water plants', repeat: 'daily', due_date: todayKey(), created_at: T, deleted_at: null })
    await p.saveTask({ id: 'sub', title: 'Balcony', parent_id: 'rep', created_at: T, deleted_at: null })
    const { result } = renderHook(() => useTasks(), { wrapper })
    const get = (id: string) => result.current.data!.find((t) => t.id === id)!
    await waitFor(() => expect(get('sub')).toBeTruthy())

    // The server goes away: nothing is saved and the tick comes back off, after it was shown.
    await down(true)
    const failed = p.setDone({ task: get('rep'), doneNow: true }); failed.catch(() => undefined)
    await expect(failed).rejects.toBeTruthy()
    await down(false)
    expect((await live('planner', 'tasks')).map((t) => t.done_at)).toEqual([null, null])
    expect(get('rep').done_at).toBeNull()

    const task = get('rep')
    await Promise.all([p.setDone({ task, doneNow: true }), p.setDone({ task, doneNow: true })])
    const after = await live('planner', 'tasks')
    expect(after).toHaveLength(4)
    const done = after.find((t) => t.id === 'rep')!; const next = after.find((t) => t.title === 'Water plants' && t.id !== 'rep')!
    expect(after.find((t) => t.id === 'sub')!.done_at).toBe(done.done_at)
    // The phone finds the next occurrence by this, and calls it untouched by the second line.
    expect(next).toMatchObject({ created_at: done.done_at, done_at: null })
    expect(next.updated_at).toBe(next.created_at)
    expect(after.filter((t) => t.parent_id === next.id && t.done_at === null)).toHaveLength(1)

    await waitFor(() => expect(result.current.data).toHaveLength(4))
    await p.setDone({ task: get('rep'), doneNow: false })
    expect((await live('planner', 'tasks')).map((t) => [t.id, t.done_at]).sort()).toEqual([['rep', null], ['sub', null]])
    await p.deleteTask('rep')
    expect(await live('planner', 'tasks')).toHaveLength(0)
  })

  it('habit taps show at once, come back off when the server is gone, and save after it returns', async () => {
    const h = run(useHealthActions); const date = todayKey()
    const { result } = renderHook(() => useHabitLogs(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const count = () => qc.getQueryData<HabitLog[]>(['hl', 'habit_logs'])!.find((l) => l.habit_id === 'tap' && l.date === date)?.count
    const tap = (n: number) => h.setHabitCount({ habit_id: 'tap', date, count: n, existing: qc.getQueryData<HabitLog[]>(['hl', 'habit_logs'])!.find((l) => l.habit_id === 'tap' && l.date === date) })
    await down(true)
    const taps = [tap(1), tap(2), tap(3)]
    expect(count()).toBe(3)
    expect((await Promise.allSettled(taps)).every((r) => r.status === 'rejected')).toBe(true)
    expect(count()).toBeUndefined()
    await down(false)
    await Promise.all([tap(1), tap(2)]); await Promise.all([tap(0), tap(1)])
    expect((await rows('health', 'habit_logs')).filter((l) => l.habit_id === 'tap')).toEqual([expect.objectContaining({ count: 1, deleted_at: null })])
    await waitFor(() => expect(count()).toBe(1))
  })

  it('lists longer than one page load whole while rows are being saved', async () => {
    const N = 1500
    const ids = Array.from({ length: N }, (_, i) => `l${String(i).padStart(4, '0')}`)
    const base = { created_at: T, updated_at: T, deleted_at: null }
    const put = async (schema: string, table: string, list: object[]) => { const { error } = await supabase.schema(schema as 'public').from(table).insert(list); expect(error).toBeNull() }
    await put('health', 'habit_logs', ids.map((id, i) => ({ ...base, id, habit_id: 'h', count: 1, date: new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10) })))
    await put('planner', 'tasks', ids.map((id) => ({ ...base, id, title: id })))
    for (const [schema, table, hook] of [['health', 'habit_logs', useHabitLogs], ['planner', 'tasks', useTasks]] as const) {
      const { result } = renderHook(() => hook(), { wrapper })
      for (let i = 0; i < 5; i++) await supabase.schema(schema as 'public').from(table).update({ updated_at: Date.now() + i }).in('id', ids.slice(i * 20, i * 20 + 20))
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(new Set((result.current.data as { id: string }[]).map((r) => r.id).filter((id) => id.startsWith('l'))).size, table).toBe(N)
    }
  }, 30_000)

  it('settings, and an edit or delete from a computer whose clock runs behind', async () => {
    await saveShared('areas.enabled', ['money'])
    expect((await loadShared())['areas.enabled']).toEqual(['money'])
    // The phone stamped this 5 minutes ahead of this computer.
    const ahead = Date.now() + 300_000
    const { error } = await supabase.schema('finance').from('tags').insert({ id: 'late', name: 'Phone', color: 'teal', created_at: ahead, updated_at: ahead, deleted_at: null })
    expect(error).toBeNull()
    const { observe } = await import('@ct/shared/lib/stamps')
    observe(await live('finance', 'tags'))
    await run(F.useDeleteTag).mutateAsync('late')
    expect((await live('finance', 'tags')).map((t) => t.id)).not.toContain('late')
  })
})
