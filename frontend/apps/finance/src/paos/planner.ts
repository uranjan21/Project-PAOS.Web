/**
 * Workspace (goals, milestones, projects, tasks) on web: mirrors mobile/src/modules/tasks (schema `planner`;
 * the area id stays `planner`). Link rules and derived progress live in ./workspace.ts.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { PULSE_HOLD, optimistic, patchRows, thenRefetch } from './optimistic'
import { supabase } from '@ct/shared/lib/supabase'
import { loadShared, saveShared } from '@ct/shared/lib/sharedSettings'
import { newId, now, type Stamped0 } from './data'
import {
  compareMilestones, goalProgress, isGoalArchived, milestoneValue, parseWorkspaceConfig, ratio, reconcileTaskLinks, serializeWorkspaceConfig,
  type Counts, type GoalStatus, type LinkField, type LinkLookup, type TaskLinks, type WorkspaceConfig,
} from './workspace'

const pl = () => supabase.schema('planner')
export type Area = 'finance' | 'health' | 'career'
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly'
export type ProjectStatus = 'backlog' | 'planning' | 'active' | 'paused' | 'done' | 'canceled'
export const AREAS: Area[] = ['finance', 'health', 'career']
export const AREA_LABEL: Record<Area | 'general', string> = { general: 'General', finance: 'Finance', health: 'Health', career: 'Career' }
export const PROJECT_STATUSES: ProjectStatus[] = ['backlog', 'planning', 'active', 'paused', 'done', 'canceled']
export const PRIORITY = ['None', 'Low', 'Medium', 'High']

export interface Task extends Stamped0 { id: string; title: string; notes: string | null; area: Area | null; project_id: string | null; parent_id: string | null; due_date: string | null; due_time: string | null; remind_at: number | null; repeat: Repeat; repeat_days: string | null; priority: number; done_at: number | null; started_at: number | null; focus: boolean; sort_order: number; goal_id: string | null; milestone_id: string | null }
export interface Project extends Stamped0 { id: string; name: string; area: Area | null; color: string; note: string | null; due_date: string | null; start_date: string | null; status: ProjectStatus; priority: number; archived: boolean; sort_order: number; goal_id: string | null }
export interface Goal extends Stamped0 { id: string; name: string; note: string | null; area: Area | null; color: string; target_date: string | null; status: GoalStatus; priority: number; archived: boolean; sort_order: number }
export interface Milestone extends Stamped0 { id: string; name: string; goal_id: string | null; project_id: string | null; due_date: string | null; note: string | null; done_at: number | null; sort_order: number }

async function all<T>(table: string): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await pl().from(table).select('*').is('deleted_at', null).order('id').range(from, from + 999)
    if (error) throw error
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < 1000) break
  }
  return out
}
export const useTasks = () => useQuery({ queryKey: ['pl', 'tasks'], queryFn: () => all<Task>('tasks') })
export const useProjects = () => useQuery({ queryKey: ['pl', 'projects'], queryFn: () => all<Project>('projects') })
export const useGoals = () => useQuery({ queryKey: ['pl', 'goals'], queryFn: () => all<Goal>('goals') })
export const useMilestones = () => useQuery({ queryKey: ['pl', 'milestones'], queryFn: () => all<Milestone>('milestones') })

// ── Workspace options (`settings.kv` key `workspace.config`, shared with the phone) ─────────────
const fromShared = (v: unknown) => parseWorkspaceConfig(v == null ? null : typeof v === 'string' ? v : JSON.stringify(v))
export function useWorkspaceConfig() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['shared-settings'], queryFn: loadShared })
  const config = fromShared(q.data?.['workspace.config'])
  const save = async (next: WorkspaceConfig) => {
    const value = JSON.parse(serializeWorkspaceConfig(next)) as unknown
    const before = qc.getQueryData(['shared-settings'])
    qc.setQueryData(['shared-settings'], (old: object | undefined) => ({ ...old, 'workspace.config': value }))
    try { await saveShared('workspace.config', value) } catch (e) { qc.setQueryData(['shared-settings'], before); throw e }
    await qc.invalidateQueries({ queryKey: ['shared-settings'] })
  }
  return { config, save, loading: q.isLoading }
}

// ── Links and derived progress ──────────────────────────────────────────────────────────────────
export const linksOf = (t: { goal_id: string | null; project_id: string | null; milestone_id: string | null }): TaskLinks => ({ goalId: t.goal_id, projectId: t.project_id, milestoneId: t.milestone_id })
export function linkLookup(projects: Project[], milestones: Milestone[]): LinkLookup {
  return {
    project: (id) => { const p = projects.find((x) => x.id === id); return p && { goalId: p.goal_id } },
    milestone: (id) => { const m = milestones.find((x) => x.id === id); return m && { goalId: m.goal_id, projectId: m.project_id } },
  }
}
export function chooseLink(cur: TaskLinks, patch: Partial<TaskLinks>, changed: LinkField, projects: Project[], milestones: Milestone[]): TaskLinks {
  return reconcileTaskLinks({ ...cur, ...patch }, changed, linkLookup(projects, milestones))
}
/** Open / done counts of the top-level tasks matching `match`. */
export function countTasks(tasks: Task[], match: (t: Task) => boolean): Counts {
  let open = 0, done = 0
  for (const t of tasks) if (!t.parent_id && match(t)) t.done_at ? done++ : open++
  return { open, done }
}
/** Id of the task that follows the one due on `due`; the phone builds the same id, so ticking on both adds it once. */
export const nextOccurrenceId = (id: string, due: string) => `${id.split('~')[0]}~${due}`
/** Every row that ticking (`doneAt` set) or unticking a task changes; the phone's `applyTaskDone` has the same rules. */
export function doneRows(task: Task, tasks: Task[], doneAt: number | null, t: number): Task[] {
  const kids = (id: string) => tasks.filter((x) => x.parent_id === id)
  if (doneAt === null) {
    const wasDone = task.done_at
    // The next occurrence was created the moment this one was done.
    const next = wasDone !== null && task.repeat !== 'none' ? tasks.find((x) => x.created_at === wasDone && x.title === task.title && !x.parent_id && x.id !== task.id) : undefined
    const untouched = !!next && next.done_at === null && next.updated_at === next.created_at
    return [
      // If the next one was already changed, the series goes on there and this one stops repeating.
      { ...task, done_at: null, started_at: null, updated_at: t, ...(next && !untouched ? { repeat: 'none' as const, repeat_days: null } : {}) },
      ...kids(task.id).filter((x) => wasDone !== null && x.done_at === wasDone).map((x) => ({ ...x, done_at: null, updated_at: t })),
      ...(next && untouched ? [next, ...kids(next.id)].map((x) => ({ ...x, deleted_at: t, updated_at: t })) : []),
    ]
  }
  const rows: Task[] = [{ ...task, done_at: doneAt, started_at: null, updated_at: t }, ...kids(task.id).filter((x) => x.done_at === null).map((x) => ({ ...x, done_at: doneAt, started_at: null, updated_at: t }))]
  if (task.repeat === 'none' || !task.due_date || task.parent_id) return rows
  const due = nextDue(task.due_date, task.repeat, task.repeat_days, todayKey())
  const days = Math.round((parse(due).getTime() - parse(task.due_date).getTime()) / 86400000)
  const fresh = { done_at: null, started_at: null, created_at: doneAt, updated_at: doneAt, deleted_at: null }
  const wasDue = task.due_date
  /** An id still in use is left alone; one an untick removed is brought back by the save. */
  const nextId = (id: string) => { const n = nextOccurrenceId(id, wasDue); return tasks.some((x) => x.id === n) ? newId() : n }
  const next: Task = { ...task, ...fresh, id: nextId(task.id), due_date: due, remind_at: task.remind_at && task.remind_at + days * 86400000 }
  return [...rows, next, ...kids(task.id).map((x) => ({ ...x, ...fresh, id: nextId(x.id), parent_id: next.id }))]
}
export type MilestoneView = Milestone & Counts & { doneAt: number | null; dueDate: string | null; sortOrder: number; progress: number }
export function milestoneViews(milestones: Milestone[], tasks: Task[]): MilestoneView[] {
  return milestones.map((m) => {
    const c = countTasks(tasks, (t) => t.milestone_id === m.id)
    return { ...m, ...c, doneAt: m.done_at, dueDate: m.due_date, sortOrder: m.sort_order, progress: milestoneValue({ doneAt: m.done_at }, c) }
  }).sort(compareMilestones)
}
export type GoalView = Goal & Counts & { milestones: MilestoneView[]; milestonesDone: number; projects: Project[]; progress: number; over: boolean }
/** `withMilestones` false (option off) measures goals by their tasks only. Ordered as on the phone. */
export function goalViews(goals: Goal[], milestones: Milestone[], tasks: Task[], projects: Project[], withMilestones: boolean): GoalView[] {
  const ms = withMilestones ? milestoneViews(milestones, tasks) : []
  return [...goals].sort((a, b) => a.sort_order - b.sort_order || a.created_at - b.created_at).map((g) => {
    const mine = ms.filter((m) => m.goal_id === g.id); const c = countTasks(tasks, (t) => t.goal_id === g.id)
    return { ...g, ...c, milestones: mine, milestonesDone: mine.filter((m) => m.done_at !== null).length, projects: projects.filter((p) => p.goal_id === g.id), progress: goalProgress(mine.map((m) => m.progress), c), over: isGoalArchived(g) }
  })
}
export const projectProgress = (p: Project, tasks: Task[]) => { const c = countTasks(tasks, (t) => t.project_id === p.id); return { ...c, total: c.open + c.done, value: ratio(c) } }

// ── Dates and repeats (port of modules/tasks/logic.ts) ──────────────────────────────────────────
const pad = (n: number) => String(n).padStart(2, '0')
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (k: string, n: number) => { const d = parse(k); return toKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)) }
export const todayKey = () => toKey(new Date())
const dim = (y: number, m: number) => new Date(y, m + 1, 0).getDate()
const weekdays = (raw: string | null) => (raw ?? '').split(',').map((s) => parseInt(s, 10)).filter((n) => n >= 0 && n <= 6)
function stepOnce(key: string, repeat: Repeat, days: string | null): string {
  const d = parse(key)
  const anchor = () => { const n = parseInt(days ?? '', 10); return n >= 1 && n <= 31 ? n : d.getDate() }
  switch (repeat) {
    case 'none': return key
    case 'daily': return addDays(key, 1)
    case 'weekdays': { let n = addDays(key, 1); while ([0, 6].includes(parse(n).getDay())) n = addDays(n, 1); return n }
    case 'weekly': { const w = weekdays(days); if (!w.length) return addDays(key, 7); for (let i = 1; i <= 7; i++) { const n = addDays(key, i); if (w.includes(parse(n).getDay())) return n } return addDays(key, 7) }
    case 'monthly': { const y = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); const m = (d.getMonth() + 1) % 12; return toKey(new Date(y, m, Math.min(anchor(), dim(y, m)))) }
    case 'yearly': { const y = d.getFullYear() + 1; return toKey(new Date(y, d.getMonth(), Math.min(anchor(), dim(y, d.getMonth())))) }
  }
}
export function nextDue(due: string, repeat: Repeat, days: string | null, today: string): string {
  if (repeat === 'none') return due
  let n = stepOnce(due, repeat, days)
  for (let g = 0; n < today && g < 5000; g++) n = stepOnce(n, repeat, days)
  return n
}
export const isOverdue = (t: Task, today: string) => !!t.due_date && !t.done_at && t.due_date < today
/**
 * ONE definition of the counts shown on Home and in Workspace (2026-12-21): top-level, not-done tasks only.
 * due today = due_date === today; overdue = due_date before today (a task is never in both).
 */
export function dueSummary(tasks: Task[], today: string) {
  const open = tasks.filter((t) => !t.parent_id && !t.done_at)
  return {
    dueToday: open.filter((t) => t.due_date === today),
    overdue: open.filter((t) => !!t.due_date && t.due_date < today),
    upcoming: open.filter((t) => !!t.due_date && t.due_date > today),
  }
}
export type View = 'today' | 'upcoming' | 'all' | 'focus' | 'done'
export function inView(t: Task, v: View, today: string): boolean {
  if (t.parent_id) return false
  if (v === 'done') return !!t.done_at
  if (t.done_at) return false
  if (v === 'focus') return t.focus
  if (v === 'today') return !!t.started_at || (!!t.due_date && t.due_date <= today)
  if (v === 'upcoming') return !!t.due_date && t.due_date > today
  return true
}
export const byDue = (a: Task, b: Task) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || (a.due_time ?? '').localeCompare(b.due_time ?? '') || b.priority - a.priority || a.sort_order - b.sort_order
export function dueLabel(t: Task, today: string): string | null {
  if (!t.due_date) return null
  const d = t.due_date === today ? 'Today' : t.due_date === addDays(today, 1) ? 'Tomorrow' : t.due_date === addDays(today, -1) ? 'Yesterday' : parse(t.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  return t.due_time ? `${d} ${t.due_time}` : d
}

// ── Writes ──────────────────────────────────────────────────────────────────────────────────────
/** Tasks whose tick is being saved. */
const ticking = new Set<string>()

export function usePlannerActions() {
  const qc = useQueryClient(); const done = () => qc.invalidateQueries({ queryKey: ['pl'] })
  const { config } = useWorkspaceConfig()
  const upsert = async (table: string, row: Record<string, unknown>) => {
    const prev = typeof row.updated_at === 'number' ? row.updated_at : 0
    const t = Math.max(now(), prev + 1); const isNew = !row.id
    const payload = { ...row, id: row.id ?? newId(), updated_at: t, ...(isNew ? { created_at: t, deleted_at: null } : {}) }
    const { error } = await pl().from(table).upsert(payload, { onConflict: 'user_id,id' }); if (error) throw error
  }
  /** Updates every live row of `table` where `col` is one of `ids`. */
  const patch = async (table: string, col: string, ids: string[], values: Record<string, unknown>) => {
    if (!ids.length) return
    const { error } = await pl().from(table).update({ ...values, updated_at: now() }).in(col, ids).is('deleted_at', null); if (error) throw error
  }
  const tomb = (table: string, col: string, ids: string[]) => patch(table, col, ids, { deleted_at: now() })
  const idsWhere = async (table: string, col: string, value: string) => {
    const { data, error } = await pl().from(table).select('id').eq(col, value).is('deleted_at', null); if (error) throw error
    return ((data ?? []) as { id: string }[]).map((r) => r.id)
  }
  /** With "Complete milestones automatically" on: a milestone with tasks is done when all of them are. */
  const syncMilestone = async (id: string | null | undefined) => {
    if (!id || !config.autoComplete) return
    const [ms, ts] = await Promise.all([
      pl().from('milestones').select('*').eq('id', id).is('deleted_at', null).maybeSingle(),
      pl().from('tasks').select('done_at').eq('milestone_id', id).is('deleted_at', null).is('parent_id', null),
    ])
    if (ms.error) throw ms.error
    if (ts.error) throw ts.error
    const m = ms.data as Milestone | null; const rows = (ts.data ?? []) as { done_at: number | null }[]
    if (!m || rows.length === 0) return
    const open = rows.filter((r) => r.done_at === null).length
    if (open === 0 && m.done_at === null) await patch('milestones', 'id', [id], { done_at: now() })
    else if (open > 0 && m.done_at !== null) await patch('milestones', 'id', [id], { done_at: null })
  }
  const current = <T,>(key: string) => qc.getQueryData<T[]>(['pl', key]) ?? []
  const m = <A,>(fn: (a: A) => Promise<unknown>) => (a: A) => thenRefetch(fn(a), done)
  return {
    saveTask: m(async (r: Partial<Task> & { title: string }) => {
      const before = r.id ? current<Task>('tasks').find((t) => t.id === r.id) : undefined
      let row: Partial<Task> = r
      if (!r.id) {
        // A new task takes the Workspace defaults and whatever its project or milestone implies.
        const links = chooseLink({ goalId: r.goal_id ?? null, projectId: r.project_id ?? null, milestoneId: r.milestone_id ?? null }, {}, r.milestone_id ? 'milestone' : r.project_id ? 'project' : 'none', current<Project>('projects'), current<Milestone>('milestones'))
        const lookups = qc.getQueryData(['pl', 'projects']) !== undefined && qc.getQueryData(['pl', 'milestones']) !== undefined
        row = {
          priority: 0, repeat: 'none' as const, focus: false, sort_order: 0, ...r,
          ...(!r.parent_id && r.due_date === undefined && config.dueToday ? { due_date: todayKey() } : {}),
          ...(!r.parent_id && r.area === undefined && config.defaultArea ? { area: config.defaultArea } : {}),
          ...(lookups && !r.parent_id ? { goal_id: links.goalId, project_id: links.projectId, milestone_id: links.milestoneId } : {}),
        }
      }
      await upsert('tasks', row as Record<string, unknown>)
      // Subtasks follow their parent's goal and milestone.
      if (before && !before.parent_id && ('goal_id' in r || 'milestone_id' in r)) await patch('tasks', 'parent_id', [before.id], { goal_id: row.goal_id ?? null, milestone_id: row.milestone_id ?? null })
      if (!row.parent_id) { await syncMilestone(row.milestone_id); if (before?.milestone_id !== row.milestone_id) await syncMilestone(before?.milestone_id) }
    }),
    saveProject: m(async (r: Partial<Project> & { name: string }) => {
      const before = r.id ? current<Project>('projects').find((p) => p.id === r.id) : undefined
      await upsert('projects', (r.id ? r : { color: 'teal', status: 'active', priority: 0, archived: false, sort_order: 0, ...r }) as Record<string, unknown>)
      if (!before) return
      // A new goal carries over to the project's tasks and milestones; milestones from another goal are dropped.
      if ('goal_id' in r && (r.goal_id ?? null) !== (before.goal_id ?? null)) {
        const goal_id = r.goal_id ?? null
        await patch('milestones', 'project_id', [before.id], { goal_id })
        await patch('tasks', 'project_id', [before.id], { goal_id })
        const stale = current<Milestone>('milestones').filter((x) => x.project_id !== before.id && (x.goal_id ?? null) !== goal_id).map((x) => x.id)
        if (stale.length) { const { error } = await pl().from('tasks').update({ milestone_id: null, updated_at: now() }).eq('project_id', before.id).in('milestone_id', stale); if (error) throw error }
      }
      // Moving a project to another area moves its tasks with it, as on the phone.
      if ('area' in r && (r.area ?? null) !== (before.area ?? null)) await patch('tasks', 'project_id', [before.id], { area: r.area ?? null })
    }),
    saveGoal: m((r: Partial<Goal> & { name: string }) => upsert('goals', (r.id ? r : { color: 'teal', status: 'active', priority: 0, archived: false, sort_order: 0, ...r }) as Record<string, unknown>)),
    /** A milestone's project must belong to its goal; its tasks follow. */
    saveMilestone: m(async (r: Partial<Milestone> & { name: string }) => {
      let goal_id = r.goal_id ?? null; let project_id = r.project_id ?? null
      if (project_id) {
        const p = current<Project>('projects').find((x) => x.id === project_id)
        if (!p || (goal_id && p.goal_id !== goal_id)) project_id = null
        else goal_id = p.goal_id
      }
      await upsert('milestones', { ...(r.id ? {} : { sort_order: 0, done_at: null }), ...r, goal_id, project_id })
      if (!r.id) return
      await patch('tasks', 'milestone_id', [r.id], { goal_id })
      if (project_id) { const { error } = await pl().from('tasks').update({ milestone_id: null, updated_at: now() }).eq('milestone_id', r.id).or(`project_id.is.null,project_id.neq.${project_id}`); if (error) throw error }
    }),
    setMilestoneDone: m(({ id, doneNow }: { id: string; doneNow: boolean }) => {
      const values = { done_at: doneNow ? now() : null }
      return optimistic<Milestone>(qc, ['pl', 'milestones'], patchRows<Milestone>([id], values), () => patch('milestones', 'id', [id], values), PULSE_HOLD)
    }),
    deleteTask: m(async (id: string) => {
      const milestone = current<Task>('tasks').find((t) => t.id === id)?.milestone_id
      await tomb('tasks', 'parent_id', [id]); await tomb('tasks', 'id', [id]); await syncMilestone(milestone)
    }),
    /** The goal and its milestones go; its projects and tasks stay, without the goal (as on the phone). */
    deleteGoal: m(async (id: string) => {
      const ms = await idsWhere('milestones', 'goal_id', id)
      await patch('tasks', 'milestone_id', ms, { milestone_id: null })
      await tomb('milestones', 'id', ms)
      await patch('projects', 'goal_id', [id], { goal_id: null })
      await patch('tasks', 'goal_id', [id], { goal_id: null })
      await tomb('goals', 'id', [id])
    }),
    deleteMilestone: m(async (id: string) => { await patch('tasks', 'milestone_id', [id], { milestone_id: null }); await tomb('milestones', 'id', [id]) }),
    /** keepTasks: tasks stay but lose the project (as on the phone). */
    deleteProject: m(async ({ id, keepTasks }: { id: string; keepTasks: boolean }) => {
      if (keepTasks) await patch('tasks', 'project_id', [id], { project_id: null }); else await tomb('tasks', 'project_id', [id])
      await patch('milestones', 'project_id', [id], { project_id: null })
      await patch('resources', 'project_id', [id], { project_id: null })
      await tomb('projects', 'id', [id])
    }),
    /**
     * Done/undone, as on the phone: subtasks follow, and a repeating task stays as history while its next occurrence
     * is added. Undoing takes that back while it is untouched. One request, so it saves whole or not at all.
     */
    setDone: m(async ({ task, doneNow }: { task: Task; doneNow: boolean }) => {
      // A second press (or key) while the first is saving would add the next occurrence twice.
      if (ticking.has(task.id)) return
      ticking.add(task.id)
      const values = { done_at: doneNow ? now() : null, started_at: null }
      const save = async () => {
        const { error } = await pl().from('tasks').upsert(doneRows(task, current<Task>('tasks'), values.done_at, now()), { onConflict: 'user_id,id' }); if (error) throw error
      }
      try { await optimistic<Task>(qc, ['pl', 'tasks'], patchRows<Task>([task.id], values), save, PULSE_HOLD) } finally { ticking.delete(task.id) }
      await syncMilestone(task.milestone_id)
    }),
  }
}
