/**
 * Global data search for the ⌘K palette — web port of the phone's Search
 * (mobile/src/core/search/sources.ts + each module's hub.ts).
 *
 * Same sources, same match columns, same per-group limits as the phone; the data comes from the
 * synced Supabase schemas (finance, health, career, planner = Workspace) via `ilike`, filtered to live rows
 * (`deleted_at is null`). Row-level security scopes every query to the signed-in user, so with
 * sync off the groups are simply empty. Groups come back in the phone's order: Finance, Health,
 * Career, Workspace, Settings.
 */
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@ct/shared/lib/supabase'

export interface SearchHit {
  key: string
  title: string
  detail?: string
  /** Signed paise shown on the right (phone: through <Amount>). */
  amountPaise?: number
  /** Web route that holds the thing. The web has no per-record pages, so this is its list page. */
  to: string
}
export interface SearchGroup { id: string; name: string; hits: SearchHit[]; more?: { label: string; to: string } }

const LIMIT = 3
const COUNT_CAP = 50
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** PostgREST `or(...)` is comma/paren separated and `%`/`_` are wildcards: strip them from the term. */
const clean = (q: string) => q.replace(/[%_,()*\\]/g, ' ').replace(/\s+/g, ' ').trim()

function shortDate(ms: number): string {
  const d = new Date(ms)
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`
  return d.getFullYear() === new Date().getFullYear() ? base : `${base} ${d.getFullYear()}`
}

type Row = Record<string, any>
async function rows(schema: string, table: string, build: (q: any) => any): Promise<Row[]> {
  const { data, error } = await build(supabase.schema(schema).from(table).select('*').is('deleted_at', null))
  if (error) throw error
  return (data ?? []) as Row[]
}

async function safe(id: string, name: string, run: () => Promise<Omit<SearchGroup, 'id' | 'name'>>): Promise<SearchGroup> {
  try {
    return { id, name, ...(await run()) }
  } catch {
    return { id, name, hits: [] }
  }
}

const ACCOUNT_LABEL: Record<string, string> = { bank: 'Bank account', credit_card: 'Credit card', cash: 'Cash', wallet: 'Wallet', person_loan: 'Person / loan' }

async function searchFinance(q: string): Promise<Omit<SearchGroup, 'id' | 'name'>> {
  const t = `%${q}%`
  const [txs, accounts, categories, bills, goals, allAccounts, allCats] = await Promise.all([
    rows('finance', 'transactions', (b) => b.or(`note.ilike.${t},description.ilike.${t}`).order('occurred_at', { ascending: false }).limit(COUNT_CAP + 1)),
    rows('finance', 'accounts', (b) => b.ilike('name', t).order('sort_order').limit(LIMIT)),
    rows('finance', 'categories', (b) => b.eq('hidden', false).ilike('name', t).order('sort_order').limit(LIMIT)),
    rows('finance', 'recurring', (b) => b.ilike('name', t).limit(LIMIT)),
    rows('finance', 'goals', (b) => b.ilike('name', t).limit(LIMIT)),
    rows('finance', 'accounts', (b) => b),
    rows('finance', 'categories', (b) => b),
  ])
  const acct = new Map(allAccounts.map((a) => [a.id, a.name as string]))
  const cat = new Map(allCats.map((c) => [c.id, c as Row]))
  const hits: SearchHit[] = [
    ...accounts.map((a) => ({ key: `account:${a.id}`, title: a.name, detail: ACCOUNT_LABEL[a.type] ?? 'Account', to: '/app/finance/accounts' })),
    ...categories.map((c) => ({ key: `category:${c.id}`, title: c.name, detail: c.parent_id ? 'Subcategory' : 'Category', to: '/app/finance/more' })),
    ...bills.map((r) => ({ key: `recurring:${r.id}`, title: r.name, detail: r.active ? 'Repeating' : 'Repeating · paused', amountPaise: r.amount_paise, to: '/app/finance/bills' })),
    ...goals.map((g) => ({ key: `goal:${g.id}`, title: g.name, detail: g.completed_at ? 'Goal · reached' : 'Goal', to: '/app/finance/goals' })),
    ...txs.slice(0, LIMIT).map((tx) => {
      const c = tx.category_id ? cat.get(tx.category_id) : undefined
      const parent = c?.parent_id ? cat.get(c.parent_id) : undefined
      const category = c ? (parent ? `${parent.name} › ${c.name}` : c.name) : 'Transfer'
      const sign = tx.type === 'expense' ? -1 : tx.type === 'income' ? 1 : 1
      return {
        key: `tx:${tx.id}`,
        title: tx.note || tx.description || c?.name || `${acct.get(tx.account_id) ?? ''} → ${acct.get(tx.to_account_id) ?? ''}`,
        detail: `${category} · ${shortDate(tx.occurred_at)}`,
        amountPaise: sign * tx.amount_paise,
        to: '/app/finance/transactions',
      }
    }),
  ]
  const extra = txs.length - LIMIT
  return { hits, more: extra > 0 ? { label: `${txs.length > COUNT_CAP ? `${COUNT_CAP}+` : extra} more transactions`, to: '/app/finance/transactions' } : undefined }
}

async function searchHealth(q: string): Promise<Omit<SearchGroup, 'id' | 'name'>> {
  const t = `%${q}%`
  const [habits, plans, exercises, foods] = await Promise.all([
    rows('health', 'habits', (b) => b.ilike('name', t).order('sort_order').limit(LIMIT)),
    rows('health', 'workout_plans', (b) => b.ilike('name', t).limit(LIMIT)),
    rows('health', 'exercises', (b) => b.ilike('name', t).limit(LIMIT)),
    rows('health', 'foods', (b) => b.ilike('name', t).limit(LIMIT)),
  ])
  return {
    hits: [
      ...habits.map((h) => ({ key: `habit:${h.id}`, title: h.name, detail: h.archived ? 'Habit · archived' : 'Habit', to: '/app/health/habits' })),
      ...plans.map((p) => ({ key: `plan:${p.id}`, title: p.name, detail: 'Workout plan', to: '/app/health/workouts' })),
      ...exercises.map((e) => ({ key: `exercise:${e.id}`, title: e.name, detail: 'Exercise', to: '/app/health/exercises' })),
      ...foods.map((f) => ({ key: `food:${f.id}`, title: f.name, detail: 'Food', to: '/app/health/foods' })),
    ],
  }
}

async function searchCareer(q: string): Promise<Omit<SearchGroup, 'id' | 'name'>> {
  const t = `%${q}%`
  const [roles, skills, certs, learnings, projects] = await Promise.all([
    rows('career', 'experiences', (b) => b.or(`company.ilike.${t},role.ilike.${t}`).order('start_date', { ascending: false }).limit(LIMIT)),
    rows('career', 'skills', (b) => b.ilike('name', t).limit(LIMIT)),
    rows('career', 'certifications', (b) => b.or(`name.ilike.${t},issuer.ilike.${t}`).limit(LIMIT)),
    rows('career', 'learnings', (b) => b.ilike('title', t).limit(LIMIT)),
    rows('career', 'career_projects', (b) => b.ilike('name', t).limit(LIMIT)),
  ])
  return {
    hits: [
      ...roles.map((r) => ({ key: `role:${r.id}`, title: r.role, detail: r.company, to: '/app/career/resume' })),
      ...skills.map((s) => ({ key: `skill:${s.id}`, title: s.name, detail: s.category ?? 'Skill', to: '/app/career/resume' })),
      ...certs.map((c) => ({ key: `cert:${c.id}`, title: c.name, detail: c.issuer ?? 'Certification', to: '/app/career/resume' })),
      ...learnings.map((l) => ({
        key: `learning:${l.id}`,
        title: l.title,
        detail: l.status === 'done' ? 'Finished' : l.status === 'in_progress' ? `${l.progress}% done` : 'Planned',
        to: '/app/career/learning',
      })),
      ...projects.map((p) => ({ key: `cproject:${p.id}`, title: p.name, detail: 'Project', to: '/app/career/resume' })),
    ],
  }
}

async function searchWorkspace(q: string): Promise<Omit<SearchGroup, 'id' | 'name'>> {
  const t = `%${q}%`
  const [tasks, projects, goals, milestones] = await Promise.all([
    // Open tasks first, then the most recently changed (phone order).
    rows('planner', 'tasks', (b) => b.or(`title.ilike.${t},notes.ilike.${t}`).order('done_at', { ascending: true, nullsFirst: true }).order('updated_at', { ascending: false }).limit(4)),
    rows('planner', 'projects', (b) => b.ilike('name', t).limit(2)),
    rows('planner', 'goals', (b) => b.or(`name.ilike.${t},note.ilike.${t}`).limit(2)),
    rows('planner', 'milestones', (b) => b.ilike('name', t).order('updated_at', { ascending: false }).limit(2)),
  ])
  const today = new Date()
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const due = (r: Row) => (!r.due_date ? 'No date' : r.due_date < key ? `Overdue · ${r.due_date}` : r.due_date === key ? 'Today' : r.due_date)
  return {
    hits: [
      ...goals.map((g) => ({ key: `goal:${g.id}`, title: g.name, detail: 'Goal', to: g.archived || g.status === 'done' || g.status === 'canceled' ? '/app/workspace/archive' : '/app/workspace/goals' })),
      ...projects.map((p) => ({ key: `project:${p.id}`, title: p.name, detail: p.archived || p.status === 'done' || p.status === 'canceled' ? `Project · ${p.status}` : 'Project', to: p.archived ? '/app/workspace/archive' : '/app/workspace/projects' })),
      ...milestones.map((m) => ({ key: `milestone:${m.id}`, title: m.name, detail: m.done_at !== null ? 'Milestone · Done' : m.due_date ? `Milestone · ${m.due_date}` : 'Milestone', to: '/app/workspace/milestones' })),
      ...tasks.map((x) => ({ key: `task:${x.id}`, title: x.title, detail: x.done_at !== null ? 'Done' : due(x), to: '/app/workspace/tasks' })),
    ],
  }
}

/** The phone's fixed Settings list, matched on title + keywords. Only pages the web has are listed. */
const SETTINGS = [
  { title: 'Profile', keywords: 'name photo', to: '/app/settings' },
  { title: 'Areas', keywords: 'finance health career workspace planner turn on off phone sync', to: '/app/settings/phone' },
  { title: 'Workspace', keywords: 'goals milestones tasks default area due date planner', to: '/app/settings/workspace' },
  { title: 'Appearance', keywords: 'theme dark light colour color', to: '/app/settings/appearance' },
  { title: 'Privacy & security', keywords: 'password sign out data', to: '/app/settings/security' },
  { title: 'Help & support', keywords: 'faq help contact feedback', to: '/support' },
  { title: 'Privacy policy', keywords: 'legal privacy', to: '/privacy-policy' },
  { title: 'Terms of service', keywords: 'legal terms', to: '/terms-of-service' },
]
function searchSettings(q: string): Omit<SearchGroup, 'id' | 'name'> {
  const needle = q.toLowerCase()
  return { hits: SETTINGS.filter((s) => `${s.title} ${s.keywords}`.toLowerCase().includes(needle)).map((s) => ({ key: `settings:${s.title}`, title: s.title, detail: 'Settings', to: s.to })) }
}

export async function runSearch(raw: string): Promise<SearchGroup[]> {
  const q = clean(raw)
  if (!q) return []
  const groups = await Promise.all([
    safe('finance', 'Finance', () => searchFinance(q)),
    safe('health', 'Health', () => searchHealth(q)),
    safe('career', 'Career', () => searchCareer(q)),
    safe('planner', 'Workspace', () => searchWorkspace(q)),
    safe('settings', 'Settings', async () => searchSettings(q)),
  ])
  return groups.filter((g) => g.hits.length > 0)
}

/** Debounced (180 ms, as on the phone) search; `undefined` while the first search for a query runs. */
export function useDataSearch(query: string, enabled: boolean) {
  const q = query.trim()
  return useQuery({
    queryKey: ['paos-search', q],
    queryFn: () => runSearch(q),
    enabled: enabled && q.length > 0,
    staleTime: 15_000,
  })
}

// ── Recent searches (phone: `search.recent` setting, newest first, 6 max) ────────────────────────
const RECENT_KEY = 'paos.search.recent'
const MAX_RECENT = 6
export function readRecent(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : []
  } catch { return [] }
}
export function pushRecent(q: string): string[] {
  const term = q.trim()
  if (!term) return readRecent()
  const next = [term, ...readRecent().filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT)
  localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  return next
}
export function clearRecent() { localStorage.removeItem(RECENT_KEY) }
