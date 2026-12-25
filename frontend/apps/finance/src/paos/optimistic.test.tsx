import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useHealthActions, type HabitLog } from './health'
import { optimistic, patchRows } from './optimistic'

type Row = { id: string; n: number }
const KEY = ['k']
const start = () => { const qc = new QueryClient(); qc.setQueryData<Row[]>(KEY, [{ id: 'a', n: 0 }, { id: 'b', n: 0 }]); return qc }
const shown = (qc: QueryClient) => qc.getQueryData<Row[]>(KEY)!.map((r) => r.n)
/** A save the test finishes by hand. */
const save = () => { let ok!: () => void, fail!: () => void; const p = new Promise<void>((res, rej) => { ok = res; fail = () => rej(new Error('offline')) }); return { work: () => p, ok, fail } }

describe('optimistic', () => {
  it('shows a change at once and takes it back when the save fails', async () => {
    const qc = start(); const s = save()
    const p = optimistic<Row>(qc, KEY, patchRows<Row>(['a'], { n: 1 }), s.work)
    expect(shown(qc)).toEqual([1, 0])
    s.fail(); await expect(p).rejects.toThrow('offline')
    expect(shown(qc)).toEqual([0, 0])
  })

  it('never leaves an unsaved change on screen when two in a row fail', async () => {
    const qc = start(); const s1 = save(); const s2 = save()
    const p1 = optimistic<Row>(qc, KEY, patchRows<Row>(['a'], { n: 1 }), s1.work)
    const p2 = optimistic<Row>(qc, KEY, patchRows<Row>(['a'], { n: 2 }), s2.work)
    s1.fail(); await expect(p1).rejects.toThrow()
    s2.fail(); await expect(p2).rejects.toThrow()
    expect(shown(qc)).toEqual([0, 0])
  })

  it('a failed change doesn’t undo another one', async () => {
    const qc = start(); const s1 = save(); const s2 = save()
    const p1 = optimistic<Row>(qc, KEY, patchRows<Row>(['a'], { n: 1 }), s1.work)
    const p2 = optimistic<Row>(qc, KEY, patchRows<Row>(['b'], { n: 5 }), s2.work)
    s2.ok(); await p2
    s1.fail(); await expect(p1).rejects.toThrow()
    expect(shown(qc)).toEqual([0, 5])
  })

  it('habit taps made offline all come back off', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch') })
    const qc = new QueryClient(); qc.setQueryData<HabitLog[]>(['hl', 'habit_logs'], [])
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    const { setHabitCount } = renderHook(() => useHealthActions(), { wrapper }).result.current
    const taps = [1, 2, 3].map((count) => setHabitCount({ habit_id: 'h', date: '2026-12-22', count, existing: undefined }))
    expect(qc.getQueryData<HabitLog[]>(['hl', 'habit_logs'])).toEqual([expect.objectContaining({ count: 3 })])
    expect((await Promise.allSettled(taps)).map((r) => r.status)).toEqual(['rejected', 'rejected', 'rejected'])
    expect(qc.getQueryData(['hl', 'habit_logs'])).toEqual([])
    vi.unstubAllGlobals()
  })
})
