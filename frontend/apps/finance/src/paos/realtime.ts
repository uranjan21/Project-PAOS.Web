/**
 * Supabase Realtime for the PAOS tables the phone also syncs (see supabase/migrations/20261220170000_realtime.sql
 * in the mobile repo). Any insert/update from the phone (or another tab) invalidates the matching TanStack query
 * keys so the screen refreshes within a moment. Mounted for every page from the app shell (`useAccountData`); the
 * subscription is shared and reference-counted, so mounting it twice opens one channel.
 * To cover another schema, add it to `TABLES` with its query-key root.
 */
import { useEffect } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { supabase } from '@ct/shared/lib/supabase'

const TABLES: Record<string, { key: string; tables: string[] }> = {
  finance: {
    key: 'fin',
    tables: ['accounts', 'categories', 'transactions', 'transaction_tags', 'budgets', 'recurring', 'goals', 'goal_contributions', 'tags', 'templates',
      'groups', 'group_members', 'group_expenses', 'group_expense_payers', 'group_expense_shares', 'group_settlements', 'group_transaction_links'],
  },
  planner: { key: 'pl', tables: ['projects', 'tasks', 'goals', 'milestones', 'resources'] },
  health: {
    key: 'hl',
    tables: ['exercises', 'workout_plans', 'workout_plan_items', 'workout_schedule', 'workout_sessions', 'workout_sets', 'foods', 'meals', 'habits', 'habit_logs', 'body_metrics'],
  },
  career: {
    key: 'cr',
    tables: ['career_profile', 'experiences', 'compensation', 'education', 'skills', 'certifications', 'career_projects', 'achievements', 'learnings'],
  },
  // Workspace options, areas and theme (`settings.kv`).
  settings: { key: 'shared-settings', tables: ['kv'] },
}

let refs = 0
let seq = 0
let teardown: (() => void) | null = null

async function connect(qc: QueryClient) {
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid || refs === 0 || teardown) return // StrictMode mounts twice: only the first connect() may open the channel
  const pending = new Map<string, ReturnType<typeof setTimeout>>()
  const invalidate = (key: string) => {
    if (pending.has(key)) return
    pending.set(key, setTimeout(() => { pending.delete(key); void qc.invalidateQueries({ queryKey: [key] }) }, 250))
  }
  // Unique topic per connection: re-mounting right after a teardown must not get the still-closing channel back.
  let ch = supabase.channel(`paos-web-${uid}-${++seq}`)
  for (const [schema, { key, tables }] of Object.entries(TABLES)) {
    for (const table of tables) {
      ch = ch.on('postgres_changes', { event: '*', schema, table, filter: `user_id=eq.${uid}` }, () => invalidate(key))
    }
  }
  ch.subscribe()
  teardown = () => { pending.forEach(clearTimeout); void supabase.removeChannel(ch) }
}

/** Keeps every area's queries and the shared settings fresh while a PAOS page is mounted. */
export function usePaosRealtime() {
  const qc = useQueryClient()
  useEffect(() => {
    refs += 1
    if (refs === 1) void connect(qc)
    // Refetch everything once the tab becomes visible again (the socket may have slept).
    const onVis = () => { if (document.visibilityState === 'visible') { for (const { key } of Object.values(TABLES)) void qc.invalidateQueries({ queryKey: [key] }) } }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      refs -= 1
      if (refs === 0) { teardown?.(); teardown = null }
    }
  }, [qc])
}
