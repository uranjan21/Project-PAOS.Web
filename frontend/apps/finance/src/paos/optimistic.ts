import type { QueryClient } from '@tanstack/react-query'

/** How long a finished row stays put, so its tick can pulse before the list moves on. */
export const PULSE_HOLD = 420

type Change = (rows: never[]) => unknown[]
/** Per list: the rows without the changes still being saved, those changes, and what is on screen. */
type Layer = { base: unknown[]; pending: Change[]; shown: unknown }
const layers = new WeakMap<QueryClient, Map<string, Layer>>()

/**
 * Shows a change before the server answers (under 400ms, always) and takes it back if the save fails.
 * Only that change: others made meanwhile stay, saved or still saving.
 * The caller refetches afterwards, so the server still has the last word.
 */
export async function optimistic<T>(qc: QueryClient, key: readonly unknown[], change: (rows: T[]) => T[], work: () => Promise<unknown>, hold = 0): Promise<void> {
  const c = change as unknown as Change
  const id = JSON.stringify(key)
  const lists = layers.get(qc) ?? new Map<string, Layer>()
  layers.set(qc, lists)
  const show = (l: Layer) => { qc.setQueryData(key, l.pending.reduce((rows, f) => f(rows as never[]), l.base)); l.shown = qc.getQueryData(key) }
  /** The list's layer, starting again from the server's rows if a refetch has replaced what we showed. */
  const layer = (): Layer | undefined => {
    const now = qc.getQueryData<unknown[]>(key)
    if (!now) { lists.delete(id); return undefined }
    const l = lists.get(id) ?? { base: now, pending: [], shown: now }
    if (l.shown !== now) { l.base = now; l.shown = now }
    lists.set(id, l)
    return l
  }
  let applied = false
  const apply = () => {
    void qc.cancelQueries({ queryKey: key }, { revert: false })
    const l = layer()
    if (l) { l.pending.push(c); applied = true; show(l) }
  }
  const settle = (saved: boolean) => {
    const l = applied ? layer() : undefined
    if (!l) return
    l.pending = l.pending.filter((f) => f !== c)
    if (saved) l.base = c(l.base as never[])
    else show(l)
    if (!l.pending.length) lists.delete(id)
  }
  const timer = hold ? setTimeout(apply, hold) : undefined
  if (!hold) apply()
  try { await work() } catch (e) { clearTimeout(timer); settle(false); throw e }
  clearTimeout(timer); settle(true)
}

/** Saves, then refetches. A failure is reported at once: with no connection, a refetch only gives up after several seconds. */
export async function thenRefetch(work: Promise<unknown>, refetch: () => Promise<unknown>): Promise<void> {
  try { await work } catch (e) { void refetch(); throw e }
  await refetch()
}

export const patchRows = <T extends { id: string }>(ids: string[], values: Partial<T>) => (rows: T[]) => rows.map((r) => (ids.includes(r.id) ? { ...r, ...values } : r))
