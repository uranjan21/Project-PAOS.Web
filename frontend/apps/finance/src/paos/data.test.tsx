import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { all, nextOccurrence, usePostRecurring, type Recurring } from './data'
import { together } from './groups'
import { useHabitLogs } from './health'
import { useTasks } from './planner'

type Call = { method: string; path: string; params: URLSearchParams; body: any }
const net = { answer: (_c: Call): { status: number; body?: unknown } => ({ status: 200, body: [] }) }
const calls: Call[] = []
vi.stubGlobal('fetch', async (input: unknown, init: RequestInit = {}) => {
  const url = new URL(String(input))
  const call = { method: init.method ?? 'GET', path: url.pathname.split('/').pop() ?? '', params: url.searchParams, body: init.body ? JSON.parse(String(init.body)) : null }
  calls.push(call)
  const { status, body } = net.answer(call)
  return new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
})

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9).getTime()
beforeEach(() => { calls.length = 0; net.answer = () => ({ status: 200, body: [] }) })

describe('all', () => {
  it('reads past 1000 rows in a complete order', async () => {
    const rows = Array.from({ length: 1234 }, (_, i) => ({ id: String(i) }))
    net.answer = (c) => { const from = Number(c.params.get('offset') ?? 0); return { status: 200, body: rows.slice(from, from + 1000) } }
    expect(await all('transactions', (q) => q.order('occurred_at', { ascending: false }))).toHaveLength(1234)
    expect(calls.map((c) => c.params.get('order'))).toEqual(['occurred_at.desc,id.asc', 'occurred_at.desc,id.asc'])
    await all('transaction_tags')
    expect(calls[2].params.get('order')).toBe('transaction_id.asc,tag_id.asc')
  })
  it.each([['habit logs', useHabitLogs], ['tasks', useTasks]])('%s are read in a complete order too', async (_name, hook) => {
    const qc = new QueryClient()
    const { result } = renderHook(() => hook(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(calls[0].params.get('order')).toBe('id.asc')
  })
})

describe('nextOccurrence matches the phone', () => {
  it('returns to the 31st after a short month', () => {
    const rule = { start_at: at(2027, 1, 31), frequency: 'monthly' as const, interval: 1 }
    const feb = nextOccurrence(rule, rule.start_at)
    expect(feb).toBe(at(2027, 2, 28))
    expect(nextOccurrence(rule, feb)).toBe(at(2027, 3, 31))
  })
  it('keeps 29 Feb and counts weeks and days', () => {
    const leap = { start_at: at(2028, 2, 29), frequency: 'yearly' as const, interval: 1 }
    expect(nextOccurrence(leap, at(2029, 2, 28))).toBe(at(2030, 2, 28))
    expect(nextOccurrence(leap, at(2031, 2, 28))).toBe(at(2032, 2, 29))
    expect(nextOccurrence({ start_at: at(2026, 12, 1), frequency: 'weekly', interval: 2 }, at(2026, 12, 1))).toBe(at(2026, 12, 15))
    expect(nextOccurrence({ start_at: at(2026, 12, 30), frequency: 'daily', interval: 3 }, at(2026, 12, 30))).toBe(at(2027, 1, 2))
  })
})

describe('usePostRecurring', () => {
  const rule = { id: 'r1', name: 'Rent', type: 'expense', amount_paise: 2500000, account_id: 'a', to_account_id: null, category_id: 'c', note: null, frequency: 'monthly', interval: 1,
    start_at: at(2026, 12, 1), end_at: null, next_at: at(2026, 12, 1), installments_total: null, installments_done: 0, active: true } as unknown as Recurring
  const post = () => {
    const qc = new QueryClient()
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    return renderHook(() => usePostRecurring(), { wrapper }).result.current.mutateAsync({ rule, post: true })
  }

  it('writes the phone’s id for the occurrence, so posting twice records it once', async () => {
    await post(); await post()
    const inserts = calls.filter((c) => c.method === 'POST')
    expect(inserts.map((c) => c.body.id)).toEqual([`r1-${rule.next_at}`, `r1-${rule.next_at}`])
    const move = calls.filter((c) => c.path === 'recurring')[0]
    expect(move.params.get('next_at')).toBe(`eq.${rule.next_at}`)
    expect(move.body.next_at).toBe(at(2027, 1, 1))
  })

  it('leaves the rule where it is when the transaction can’t be saved', async () => {
    net.answer = () => ({ status: 400, body: { message: 'no' } })
    await expect(post()).rejects.toBeTruthy()
    expect(calls.some((c) => c.path === 'recurring')).toBe(false)
  })
})

describe('together', () => {
  it('takes back what was saved when a later step fails', async () => {
    net.answer = (c) => (c.method === 'POST' && c.path === 'group_expense_shares' ? { status: 400, body: { message: 'no' } } : { status: 201, body: null })
    await expect(together(async (ins) => {
      await ins('group_expenses', [{ id: 'e' }])
      await ins('group_expense_shares', [{ id: 's' }])
      await ins('transactions', [{ id: 't' }])
    })).rejects.toBeTruthy()
    const undone = calls.filter((c) => c.method === 'PATCH')
    expect(undone.map((c) => [c.path, c.params.get('id')])).toEqual([['group_expenses', 'in.(e)'], ['group_expense_shares', 'in.(s)']])
    expect(undone[0].body.deleted_at).toBeGreaterThan(0)
    expect(calls.some((c) => c.path === 'transactions')).toBe(false)
  })
})
