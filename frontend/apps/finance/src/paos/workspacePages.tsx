/** Workspace pages: Overview, Tasks, Projects, Goals, Milestones and Archive (phone: modules/tasks). */
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import styled from 'styled-components'
import { Button, EmptyState, Input, ProgressBar, Select, SegmentedControl } from '@ledgr/ui'
import { Archive, Flag, FolderKanban, Target } from '@ct/shared/icons'
import { Pencil, Pin, Plus } from 'lucide-react'
import { Scene } from './scene'
import { Check, Eyebrow, Field, Form, GridFull, KpiStrip, KpiTile, ListRow, PageGrid, PageHead, Panel, Pill, Muted, Row, RowMain, Spacer, SplitPane, Stack, Title, Ring } from './ui'
import { DetailPanel, FilterSelect, Kbd, PanelState, SearchField, TINTS, Toolbar, catColor, useHotkeys } from './desk'
import { useAddDefault } from './add'
import {
  AREAS, AREA_LABEL, PRIORITY, PROJECT_STATUSES, byDue, chooseLink, dueLabel, dueSummary, goalViews, inView, isOverdue, linksOf, milestoneViews, projectProgress, todayKey,
  useGoals, useMilestones, useProjects, usePlannerActions, useTasks, useWorkspaceConfig,
  type Area, type Goal, type GoalView, type Milestone, type MilestoneView, type Project, type ProjectStatus, type Repeat, type Task, type View, toKey } from './planner'
import { GOAL_STATUS_LABELS, milestonesFor, projectsForGoal, type GoalStatus, type LinkField, type TaskLinks } from './workspace'
import { errorText } from '@ct/shared/lib/utils'
import { loadError } from './data'

const run = async (p: Promise<unknown>) => { try { await p } catch (e) { toast.error(errorText(e)) } }
const areaOpts = [{ value: '', label: 'General' }, ...AREAS.map((a) => ({ value: a, label: AREA_LABEL[a] }))]
const areaFilterOpts = [{ value: 'all', label: 'All areas' }, ...areaOpts]
const matches = (filter: string, area: Area | null) => filter === 'all' || (filter === '' ? area === null : area === filter)
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const pct = (v: number) => `${Math.round(v * 100)}%`
const fmtDate = (k: string) => new Date(`${k}T12:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: k.slice(0, 4) === todayKey().slice(0, 4) ? undefined : 'numeric' })
const prioOpts = PRIORITY.map((x, i) => ({ value: String(i), label: x }))

function useData() {
  const t = useTasks(); const p = useProjects(); const g = useGoals(); const m = useMilestones(); const { config } = useWorkspaceConfig()
  const loading = t.isLoading || p.isLoading || g.isLoading || m.isLoading; const error = loadError([t, p, g, m])
  return { tasks: t.data ?? [], projects: p.data ?? [], goals: g.data ?? [], milestones: m.data ?? [], config, loading, error }
}
const Dot = styled.span<{ $c: string }>`width:10px;height:10px;border-radius:9999px;flex:none;background:${({ $c }) => $c};`
const GoalChip = ({ goal }: { goal: Pick<Goal, 'name' | 'color'> }) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}><Dot $c={catColor(goal)} />{goal.name}</span>
const ArchiveLink = ({ go }: { go: (s: string) => void }) => <Button variant="ghost" onClick={() => go('archive')}><Archive size={14} /> Archive</Button>

/** Quick add: clears the moment you press Enter (optimistic) and keeps focus so you can type the next one. */
function QuickAdd({ placeholder, onAdd, inputRef }: { placeholder: string; onAdd: (title: string) => Promise<unknown>; inputRef?: React.RefObject<HTMLInputElement | null> }) {
  const [v, setV] = useState('')
  return <Input ref={inputRef as never} placeholder={placeholder} aria-label={placeholder} value={v} onChange={(e) => setV(e.target.value)}
    onKeyDown={(e) => { if (e.key === 'Enter' && v.trim()) { const t = v.trim(); setV(''); void run(onAdd(t)) } if (e.key === 'Escape') (e.target as HTMLInputElement).blur() }} />
}

// ── Overview ────────────────────────────────────────────────────────────────────────────────────
export function WorkspaceOverview({ go }: { go: (s: string) => void }) {
  const { tasks, projects, goals, milestones, config, loading, error } = useData(); const today = todayKey(); const { saveTask, setDone, setMilestoneDone } = usePlannerActions()
  useAddDefault('task')
  const { dueToday, overdue, upcoming } = dueSummary(tasks, today)
  const weekAgo = Date.now() - 7 * 86400000; const doneWeek = tasks.filter((t) => t.done_at && t.done_at >= weekAgo && !t.parent_id).length
  const doneToday = tasks.filter((t) => t.done_at && toKey(new Date(t.done_at)) === today && !t.parent_id).length
  const act = projects.filter((p) => p.status === 'active' && !p.archived).slice(0, 6)
  const dueList = [...overdue, ...dueToday].sort(byDue).slice(0, 10)
  const activeGoals = goalViews(goals, milestones, tasks, projects, config.milestones).filter((g) => !g.over && g.status === 'active')
  const open = milestoneViews(milestones, tasks).filter((m) => m.done_at === null)
  const month = today.slice(0, 7); const thisMonth = open.filter((m) => m.due_date?.startsWith(month)).length; const late = open.filter((m) => m.due_date && m.due_date < today).length
  return (
    <PanelState loading={loading} error={error} rows={8}>
      <PageGrid>
        <GridFull><PageHead title="Workspace" subtitle="Goals, milestones, projects and tasks" actions={<><ArchiveLink go={go} /><Button variant="outline" onClick={() => go('tasks')}>Open tasks</Button></>} /></GridFull>
        <GridFull><KpiStrip>
          <KpiTile label="Today" value={`${doneToday}/${doneToday + dueList.length}`} sub={dueToday.length === 0 ? 'All clear' : `${dueToday.length} due today`} ring={doneToday + dueList.length ? doneToday / (doneToday + dueList.length) : 0} onClick={() => go('tasks')} />
          <KpiTile label="Overdue" value={String(overdue.length)} tone={overdue.length > 0 ? 'neg' : undefined} sub={overdue.length > 0 ? 'need attention' : 'None'} onClick={() => go('tasks')} />
          {config.goals && <KpiTile label="Active goals" value={String(activeGoals.length)} sub={activeGoals.length ? `${pct(activeGoals.reduce((a, g) => a + g.progress, 0) / activeGoals.length)} on average` : 'None yet'} onClick={() => go('goals')} />}
          {config.milestones && <KpiTile label="Milestones due" value={String(thisMonth)} tone={late > 0 ? 'neg' : undefined} sub={late > 0 ? `this month · ${late} overdue` : 'this month'} onClick={() => go('milestones')} />}
          {!(config.goals && config.milestones) && <KpiTile label="Upcoming" value={String(upcoming.length)} sub="scheduled ahead" onClick={() => go('tasks')} />}
          <KpiTile label="Done this week" value={String(doneWeek)} sub="last 7 days" />
        </KpiStrip></GridFull>
        <Panel span={7} title="Due & overdue" subtitle="Tick to complete" actions={<Button size="sm" variant="ghost" onClick={() => go('tasks')}>See all ›</Button>}>
          <QuickAdd placeholder="Add a task for today and press Enter" onAdd={(title) => saveTask({ title, due_date: today })} />
          {dueList.length === 0 && <EmptyState scene="done" title="Nothing due" description="Enjoy the quiet." />}
          {dueList.map((t) => <ListRow key={t.id}><Check checked={!!t.done_at} aria-label={`Mark ${t.title} done`} onChange={(e) => run(setDone({ task: t, doneNow: e.target.checked }))} />
            <RowMain><Title>{t.title}</Title><Muted style={isOverdue(t, today) ? { color: 'var(--destructive)' } : undefined}>{isOverdue(t, today) ? `${dueLabel(t, today)} · overdue` : 'Today'}</Muted></RowMain></ListRow>)}
        </Panel>
        <Panel span={5} title="Active projects" actions={<Button size="sm" variant="ghost" onClick={() => go('projects')}>See all ›</Button>}>
          {act.length === 0 && <EmptyState title="No active projects" />}
          {act.map((p) => { const g = projectProgress(p, tasks); return <ListRow key={p.id}><Ring value={g.value}>{Math.round(g.value * 100)}%</Ring><RowMain><Title>{p.name}</Title><Muted>{g.done}/{g.total} tasks</Muted></RowMain></ListRow> })}
        </Panel>
        {config.goals && <Panel span={config.milestones ? 7 : 12} title="Active goals" actions={<Button size="sm" variant="ghost" onClick={() => go('goals')}>See all ›</Button>}>
          {activeGoals.length === 0 && <EmptyState title="No active goals" action={<Button size="sm" onClick={() => go('goals')}>Add a goal</Button>} />}
          {activeGoals.slice(0, 5).map((g) => <ListRow key={g.id}><Ring value={g.progress}>{Math.round(g.progress * 100)}%</Ring><RowMain><Title><GoalChip goal={g} /></Title>
            <Muted style={{ fontSize: 13 }}>{[pct(g.progress), g.milestones.length && `${g.milestonesDone}/${g.milestones.length} milestones`, g.target_date && `target ${fmtDate(g.target_date)}`].filter(Boolean).join(' · ')}</Muted></RowMain></ListRow>)}
        </Panel>}
        {config.milestones && <Panel span={config.goals ? 5 : 12} title="Next milestones" actions={<Button size="sm" variant="ghost" onClick={() => go('milestones')}>See all ›</Button>}>
          {open.length === 0 && <EmptyState title="No open milestones" />}
          {open.slice(0, 6).map((m) => <ListRow key={m.id}><Check checked={false} aria-label={`Mark ${m.name} done`} onChange={() => run(setMilestoneDone({ id: m.id, doneNow: true }))} />
            <RowMain><Title>{m.name}</Title><Muted style={m.due_date && m.due_date < today ? { color: 'var(--destructive)' } : undefined}>{[m.due_date ? fmtDate(m.due_date) : 'No date', goals.find((g) => g.id === m.goal_id)?.name].filter(Boolean).join(' · ')}</Muted></RowMain></ListRow>)}
        </Panel>}
        <GridFull><Scene kind="planner" height={72} /></GridFull>
      </PageGrid>
    </PanelState>
  )
}

// ── Tasks ───────────────────────────────────────────────────────────────────────────────────────
const Cur = styled.div<{ $on: boolean }>`
  display:flex;align-items:center;gap:${({ theme }) => theme.spacing[3]};padding:8px 10px;border-radius:${({ theme }) => theme.radii.md};cursor:pointer;
  border:1px solid ${({ theme, $on }) => ($on ? theme.color.ring : 'transparent')};background:${({ theme, $on }) => ($on ? theme.color.sage : 'transparent')};
  &:hover{background:${({ theme }) => theme.color.muted};}
`
function InlineTitle({ task, done, onSave, edit, setEdit }: { task: Task; done: boolean; onSave: (t: string) => void; edit: boolean; setEdit: (b: boolean) => void }) {
  const [v, setV] = useState(task.title)
  useEffect(() => { if (edit) setV(task.title) }, [edit, task.title])
  if (!edit) return <Title onDoubleClick={() => setEdit(true)} title="Double-click or press e to edit" style={done ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>{task.title}</Title>
  const commit = () => { setEdit(false); if (v.trim() && v.trim() !== task.title) onSave(v.trim()) }
  return <Input autoFocus aria-label="Task title" value={v} onClick={(e) => e.stopPropagation()} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEdit(false) }} />
}
export function TasksPage() {
  const { tasks, projects, goals, milestones, config, loading, error } = useData(); const actions = usePlannerActions(); const today = todayKey()
  const [view, setView] = useState<View>('today'); const [area, setArea] = useState('all'); const [q, setQ] = useState('')
  const [goal, setGoal] = useState(''); const [project, setProject] = useState('')
  const goalFilter = config.goals ? goal : ''
  const filtered = (t: Task) => matches(area, t.area) && (!goalFilter || t.goal_id === goalFilter) && (!project || t.project_id === project)
  const [cur, setCur] = useState<string | null>(null); const [panel, setPanel] = useState<Task | 'new' | null>(null); const [editing, setEditing] = useState<string | null>(null)
  const quick = useRef<HTMLInputElement | null>(null)
  useAddDefault(() => quick.current?.focus())
  const list = useMemo(() => tasks.filter((t) => inView(t, view, today) && filtered(t) && (!q.trim() || t.title.toLowerCase().includes(q.trim().toLowerCase()))).sort(byDue), [tasks, view, today, area, goalFilter, project, q])
  const subs = (id: string) => tasks.filter((t) => t.parent_id === id)
  const pname = (id: string | null) => projects.find((p) => p.id === id)?.name
  const curTask = list.find((t) => t.id === cur) ?? null
  const step = (d: number) => { if (!list.length) return; const i = list.findIndex((t) => t.id === cur); const n = list[Math.max(0, Math.min(list.length - 1, i < 0 ? 0 : i + d))]; setCur(n.id); if (panel && panel !== 'new') setPanel(n); document.getElementById(`task-${n.id}`)?.scrollIntoView({ block: 'nearest' }) }
  useHotkeys({
    j: () => step(1), k: () => step(-1), ArrowDown: () => step(1), ArrowUp: () => step(-1),
    x: () => curTask && run(actions.setDone({ task: curTask, doneNow: !curTask.done_at })),
    f: () => curTask && run(actions.saveTask({ ...curTask, focus: !curTask.focus })),
    e: () => curTask && setEditing(curTask.id), n: () => quick.current?.focus(),
    Escape: () => { setPanel(null); setEditing(null) },
  })
  const counts = (v: View) => tasks.filter((t) => inView(t, v, today) && filtered(t)).length
  const lbl = (v: View, n: string) => `${n} · ${counts(v)}`
  return (
    <PanelState loading={loading} error={error} rows={8}>
      <PageGrid>
        <GridFull><PageHead title="Tasks" subtitle="j / k move · x done · f focus · e edit · n new" actions={<Button onClick={() => setPanel('new')}><Plus size={14} /> Full editor</Button>} /></GridFull>
        <GridFull><Toolbar>
          <SegmentedControl value={view} onChange={(v) => setView(v as View)} options={[{ value: 'today', label: lbl('today', 'Today') }, { value: 'upcoming', label: lbl('upcoming', 'Upcoming') }, { value: 'all', label: lbl('all', 'All') }, { value: 'focus', label: lbl('focus', 'Focus') }, { value: 'done', label: lbl('done', 'Done') }]} />
          <Spacer /><SearchField placeholder="Search tasks" aria-label="Search tasks" value={q} onChange={(e) => setQ(e.target.value)} />
          {config.goals && goals.length > 0 && <FilterSelect aria-label="Goal" value={goal} onChange={(e) => setGoal(e.target.value)}><option value="">All goals</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</FilterSelect>}
          {projects.length > 0 && <FilterSelect aria-label="Project" value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{projects.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</FilterSelect>}
          <FilterSelect aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}>{areaFilterOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</FilterSelect>
        </Toolbar></GridFull>
        <GridFull><SplitPane $right={420} $open={!!panel}>
          <Panel span={0} title={cap(view)} subtitle={`${list.length} task${list.length === 1 ? '' : 's'}`}>
            <QuickAdd inputRef={quick} placeholder="Add a task and press Enter  ( n )" onAdd={(title) => actions.saveTask({ title, due_date: view === 'today' ? today : undefined, focus: view === 'focus', area: area === 'all' ? undefined : ((area || null) as Area | null), project_id: project || null, goal_id: goalFilter || null })} />
            {list.length === 0 ? <EmptyState title={q ? 'No tasks match' : view === 'today' ? 'All clear for today' : view === 'focus' ? 'Nothing in Focus' : view === 'done' ? 'Nothing done yet' : 'No tasks here'} description={q ? undefined : 'Type above and press Enter to add one.'} /> : (
              <div role="listbox" aria-label="Tasks">{list.map((t) => { const ss = subs(t.id); const label = dueLabel(t, today); const late = isOverdue(t, today)
                return <Cur key={t.id} id={`task-${t.id}`} $on={cur === t.id} role="option" aria-selected={cur === t.id} onClick={() => { setCur(t.id); setPanel(t) }}>
                  <Check checked={!!t.done_at} aria-label={`Mark ${t.title} done`} onClick={(e) => e.stopPropagation()} onChange={(e) => run(actions.setDone({ task: t, doneNow: e.target.checked }))} />
                  <RowMain><InlineTitle task={t} done={!!t.done_at} edit={editing === t.id} setEdit={(b) => setEditing(b ? t.id : null)} onSave={(title) => run(actions.saveTask({ ...t, title }))} />
                    <Muted style={{ fontSize: 13 }}>{[label && (late ? `${label} · overdue` : label), pname(t.project_id), config.goals && goals.find((g) => g.id === t.goal_id)?.name, config.milestones && milestones.find((m) => m.id === t.milestone_id)?.name, ss.length ? `${ss.filter((s) => s.done_at).length}/${ss.length} subtasks` : null, t.priority ? PRIORITY[t.priority] : null, t.repeat !== 'none' ? `repeats ${t.repeat}` : null].filter(Boolean).join(' · ')}</Muted></RowMain>
                  {late && <Pill $tone="warn">Late</Pill>}
                  <Button size="sm" variant="ghost" aria-label={t.focus ? 'Remove from Focus' : 'Add to Focus'} onClick={(e) => { e.stopPropagation(); void run(actions.saveTask({ ...t, focus: !t.focus })) }}><Pin size={16} fill={t.focus ? 'currentColor' : 'none'} /></Button>
                </Cur> })}</div>)}
          </Panel>
          {panel ? <DetailPanel title={panel === 'new' ? 'New task' : 'Task'} onClose={() => setPanel(null)}>
            <TaskForm key={panel === 'new' ? 'new' : panel.id} task={panel === 'new' ? null : (tasks.find((t) => t.id === panel.id) ?? panel)} onDone={() => setPanel(null)} />
          </DetailPanel> : null}
        </SplitPane></GridFull>
        <GridFull><Muted>Shortcuts: <Kbd>j</Kbd> <Kbd>k</Kbd> move · <Kbd>x</Kbd> done · <Kbd>f</Kbd> focus · <Kbd>e</Kbd> edit title · click for details · <Kbd>n</Kbd> new · <Kbd>Esc</Kbd> close</Muted></GridFull>
      </PageGrid>
    </PanelState>
  )
}

function TaskForm({ task, onDone }: { task: Task | null; onDone: () => void }) {
  const actions = usePlannerActions(); const { tasks, projects, goals, milestones, config } = useData()
  const [f, setF] = useState({ title: task?.title ?? '', notes: task?.notes ?? '', due: task ? (task.due_date ?? '') : config.dueToday ? todayKey() : '', time: task?.due_time ?? '', repeat: (task?.repeat ?? 'none') as Repeat, priority: task?.priority ?? 0, area: task ? (task.area ?? '') : (config.defaultArea ?? ''), focus: task?.focus ?? false, status: task?.done_at ? 'done' : task?.started_at ? 'doing' : 'todo' })
  const [links, setLinks] = useState<TaskLinks>(() => (task ? linksOf(task) : { goalId: null, projectId: null, milestoneId: null }))
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))
  const pick = (patch: Partial<TaskLinks>, changed: LinkField) => {
    setLinks((cur) => chooseLink(cur, patch, changed, projects, milestones))
    const area = patch.projectId && projects.find((p) => p.id === patch.projectId)
    if (area) set('area', area.area ?? '')
  }
  const goalId = config.goals ? links.goalId : null
  const projectOpts = projectsForGoal(projects.filter((p) => !p.archived || p.id === links.projectId).map((p) => ({ ...p, goalId: p.goal_id })), goalId)
  const msOpts = milestonesFor(milestones.filter((m) => m.done_at === null || m.id === links.milestoneId).map((m) => ({ ...m, goalId: m.goal_id, projectId: m.project_id })), goalId, links.projectId)
  const subs = task ? tasks.filter((t) => t.parent_id === task.id) : []
  const isSub = !!task?.parent_id
  async function save(e: React.FormEvent) {
    e.preventDefault()
    const t = Date.now(); const base = task ?? ({} as Partial<Task>)
    await run(actions.saveTask({ ...base, title: f.title.trim(), notes: f.notes.trim() || null, due_date: f.due || null, due_time: f.due && f.time ? f.time : null, repeat: f.due ? f.repeat : 'none',
      repeat_days: f.due && f.repeat === 'weekly' ? String(new Date(`${f.due}T12:00`).getDay()) : f.due && (f.repeat === 'monthly' || f.repeat === 'yearly') ? String(Number(f.due.slice(8))) : null,
      priority: f.priority, area: (f.area || null) as Area | null, goal_id: links.goalId, project_id: links.projectId, milestone_id: links.milestoneId, focus: f.focus,
      done_at: f.status === 'done' ? (task?.done_at ?? t) : null, started_at: f.status === 'doing' ? (task?.started_at ?? t) : null }).then(onDone))
  }
  return (
    <Form onSubmit={save} style={{ padding: 0 }}>
      <Field>Task<Input value={f.title} onChange={(e) => set('title', e.target.value)} autoFocus={!task} /></Field>
      <Field>Notes<Input value={f.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
      <Field>Status<Select value={f.status} onChange={(v) => set('status', String(v))} options={[{ value: 'todo', label: 'Not started' }, { value: 'doing', label: 'In progress' }, { value: 'done', label: 'Done' }]} /></Field>
      <Row><Field style={{ flex: 1 }}>Due<Input type="date" value={f.due} onChange={(e) => set('due', e.target.value)} /></Field><Field style={{ flex: 1 }}>Time<Input type="time" value={f.time} onChange={(e) => set('time', e.target.value)} disabled={!f.due} /></Field></Row>
      <Field>Repeat<Select value={f.repeat} onChange={(v) => set('repeat', v as Repeat)} options={['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'].map((r) => ({ value: r, label: r === 'none' ? 'Never' : cap(r) }))} /></Field>
      <Row><Field style={{ flex: 1 }}>Priority<Select value={String(f.priority)} onChange={(v) => set('priority', Number(v))} options={prioOpts} /></Field>
        <Field style={{ flex: 1 }}>Area<Select value={f.area} onChange={(v) => set('area', String(v) as Area | '')} options={areaOpts} /></Field></Row>
      {!isSub && <>
        {config.goals && <Field>Goal<Select value={links.goalId ?? ''} onChange={(v) => pick({ goalId: String(v) || null }, 'goal')} options={[{ value: '', label: 'None' }, ...goals.filter((g) => (!g.archived && g.status !== 'done' && g.status !== 'canceled') || g.id === links.goalId).map((g) => ({ value: g.id, label: g.name }))]} /></Field>}
        <Field>Project<Select value={links.projectId ?? ''} onChange={(v) => pick({ projectId: String(v) || null }, v ? 'project' : 'none')} options={[{ value: '', label: 'None' }, ...projectOpts.map((p) => ({ value: p.id, label: p.name }))]} /></Field>
        {config.milestones && <Field>Milestone<Select value={links.milestoneId ?? ''} onChange={(v) => pick({ milestoneId: String(v) || null }, v ? 'milestone' : 'none')} options={[{ value: '', label: 'None' }, ...msOpts.map((m) => ({ value: m.id, label: m.name }))]} /></Field>}
      </>}
      <label><input type="checkbox" checked={f.focus} onChange={(e) => set('focus', e.target.checked)} /> In Focus</label>
      {task && !isSub && <Stack>
        <Eyebrow>Subtasks</Eyebrow>
        {subs.map((s) => <Row key={s.id}><Check checked={!!s.done_at} aria-label={`Mark ${s.title} done`} onChange={(e) => run(actions.setDone({ task: s, doneNow: e.target.checked }))} /><span style={{ flex: 1 }}>{s.title}</span><Button type="button" size="sm" variant="ghost" onClick={() => run(actions.deleteTask(s.id))}>Remove</Button></Row>)}
        <QuickAdd placeholder="Add a subtask and press Enter" onAdd={(title) => actions.saveTask({ title, parent_id: task.id, area: task.area, project_id: task.project_id, goal_id: task.goal_id, milestone_id: task.milestone_id })} />
      </Stack>}
      <Row>{task && <Button type="button" variant="ghost" onClick={() => run(actions.deleteTask(task.id).then(onDone))}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!f.title.trim()}>Save</Button></Row>
    </Form>
  )
}

// ── Shared milestone list ───────────────────────────────────────────────────────────────────────
/** Dated checkpoints on a line: tick inline, click the name to edit. */
const Line = styled.ol`
  list-style:none;margin:0;padding:0;display:flex;flex-direction:column;
  li{position:relative;display:flex;gap:10px;align-items:flex-start;padding:8px 0;min-width:0;}
  li:not(:last-child)::before{content:'';position:absolute;left:8px;top:30px;bottom:-6px;width:2px;background:${({ theme }) => theme.color.border};}
  li > input{margin-top:2px;position:relative;}
`
const NameBtn = styled.button`all:unset;cursor:pointer;font-weight:600;overflow-wrap:anywhere;&:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};border-radius:4px;}`
function MilestoneLine({ items, onEdit, context }: { items: MilestoneView[]; onEdit: (m: Milestone) => void; context?: (m: MilestoneView) => string | undefined }) {
  const { setMilestoneDone } = usePlannerActions(); const today = todayKey()
  return <Line>{items.map((m) => { const done = m.done_at !== null; const late = !done && !!m.due_date && m.due_date < today; const n = m.open + m.done
    return <li key={m.id}><Check checked={done} aria-label={`Mark ${m.name} done`} onChange={(e) => run(setMilestoneDone({ id: m.id, doneNow: e.target.checked }))} />
      <RowMain><NameBtn type="button" onClick={() => onEdit(m)} style={done ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>{m.name}</NameBtn>
        <Muted style={{ fontSize: 13, ...(late ? { color: 'var(--destructive)' } : {}) }}>{[m.due_date ? `${fmtDate(m.due_date)}${late ? ' · overdue' : ''}` : 'No date', n ? `${m.done}/${n} tasks` : null, context?.(m)].filter(Boolean).join(' · ')}</Muted>
        {n > 0 && !done && <ProgressBar value={m.progress} height={4} />}</RowMain></li> })}</Line>
}

function MilestoneForm({ milestone, goalId, projectId, onDone }: { milestone: Milestone | null; goalId?: string | null; projectId?: string | null; onDone: () => void }) {
  const actions = usePlannerActions(); const { goals, projects, config } = useData()
  const [f, setF] = useState({ name: milestone?.name ?? '', goal: milestone ? (milestone.goal_id ?? '') : (goalId ?? ''), project: milestone ? (milestone.project_id ?? '') : (projectId ?? ''), due: milestone?.due_date ?? '', note: milestone?.note ?? '' })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))
  const projectOpts = projects.filter((p) => (!p.archived || p.id === f.project) && (!config.goals || !f.goal || p.goal_id === f.goal))
  return (
    <Form style={{ padding: 0 }} onSubmit={(e) => { e.preventDefault(); return run(actions.saveMilestone({ ...(milestone ?? {}), name: f.name.trim(), goal_id: f.goal || null, project_id: f.project || null, due_date: f.due || null, note: f.note.trim() || null }).then(onDone)) }}>
      <Field>Milestone<Input value={f.name} onChange={(e) => set('name', e.target.value)} autoFocus={!milestone} /></Field>
      {config.goals && <Field>Goal<Select value={f.goal} onChange={(v) => setF((s) => ({ ...s, goal: String(v), project: projects.find((p) => p.id === s.project)?.goal_id === String(v) || !v ? s.project : '' }))} options={[{ value: '', label: 'None' }, ...goals.map((g) => ({ value: g.id, label: g.name }))]} /></Field>}
      <Field>Project<Select value={f.project} onChange={(v) => setF((s) => ({ ...s, project: String(v), goal: v ? (projects.find((p) => p.id === String(v))?.goal_id ?? '') : s.goal }))} options={[{ value: '', label: 'None' }, ...projectOpts.map((p) => ({ value: p.id, label: p.name }))]} /></Field>
      <Field>Date<Input type="date" value={f.due} onChange={(e) => set('due', e.target.value)} /></Field>
      <Field>Note<Input value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
      <Row>{milestone && <Button type="button" variant="ghost" onClick={() => { if (window.confirm(`Delete “${milestone.name}”? Its tasks stay.`)) void run(actions.deleteMilestone(milestone.id).then(onDone)) }}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!f.name.trim()}>Save</Button></Row>
    </Form>
  )
}
/** What the right pane of Projects, Goals and Milestones shows when a milestone is being edited. */
type MsEdit = { milestone: Milestone | null; goalId?: string | null; projectId?: string | null }
const MilestonePane = ({ edit, onDone }: { edit: MsEdit; onDone: () => void }) =>
  <DetailPanel title={edit.milestone ? 'Milestone' : 'New milestone'} onClose={onDone}><MilestoneForm key={edit.milestone?.id ?? 'new'} milestone={edit.milestone} goalId={edit.goalId} projectId={edit.projectId} onDone={onDone} /></DetailPanel>

// ── Projects (board) ────────────────────────────────────────────────────────────────────────────
const Board = styled.div`display:grid;gap:${({ theme }) => theme.spacing[3]};grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));align-items:start;`
const Lane = styled.section`display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px;border-radius:${({ theme }) => theme.radii.lg};background:${({ theme }) => theme.color.muted};`
const Card = styled.button<{ $on?: boolean }>`
  all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:${({ theme }) => theme.radii.md};
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme, $on }) => ($on ? theme.color.ring : theme.color.border)};
  &:hover{border-color:${({ theme }) => theme.color.input};} &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
`
export function ProjectsPage({ go }: { go: (s: string) => void }) {
  const { tasks, projects, goals, config, loading, error } = useData()
  const [area, setArea] = useState('all'); const [goal, setGoal] = useState(''); const [edit, setEdit] = useState<Project | 'new' | null>(null); const [open, setOpen] = useState<string | null>(null); const [showDone, setShowDone] = useState(false); const [ms, setMs] = useState<MsEdit | null>(null)
  useAddDefault(() => setEdit('new'))
  const live = projects.filter((p) => !p.archived && (showDone || (p.status !== 'done' && p.status !== 'canceled')) && matches(area, p.area) && (!config.goals || !goal || p.goal_id === goal))
  const sel = projects.find((p) => p.id === open)
  const lanes: ProjectStatus[] = showDone ? ['active', 'planning', 'paused', 'backlog', 'done', 'canceled'] : ['active', 'planning', 'paused', 'backlog']
  return (
    <PanelState loading={loading} error={error} rows={8}>
      <PageGrid>
        <GridFull><PageHead title="Projects" subtitle="Outcomes with an end, grouped by status" actions={<>
          {config.goals && goals.length > 0 && <FilterSelect aria-label="Goal" value={goal} onChange={(e) => setGoal(e.target.value)}><option value="">All goals</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</FilterSelect>}
          <FilterSelect aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}>{areaFilterOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</FilterSelect>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />Show done</label>
          <ArchiveLink go={go} />
          <Button onClick={() => { setMs(null); setEdit('new') }}><Plus size={14} /> New project</Button></>} /></GridFull>
        <GridFull><SplitPane $right={440} $open={!!sel || !!edit || !!ms}>
          <div>
            {live.length === 0 ? <EmptyState icon={<FolderKanban />} title="No projects yet" description="A project is an outcome with an end, like moving house or a certification." action={<Button onClick={() => setEdit('new')}>New project</Button>} /> : (
              <Board>{lanes.map((st) => { const ps = live.filter((p) => p.status === st).sort((a, b) => b.priority - a.priority || a.sort_order - b.sort_order)
                return <Lane key={st} aria-label={`${cap(st)} projects`}><Row><Eyebrow>{cap(st)}</Eyebrow><Spacer /><Pill $tone="neutral">{ps.length}</Pill></Row>
                  {ps.length === 0 && <Muted style={{ fontSize: 13 }}>Nothing here.</Muted>}
                  {ps.map((p) => { const g = projectProgress(p, tasks); const gl = config.goals ? goals.find((x) => x.id === p.goal_id) : undefined
                    return <Card key={p.id} type="button" $on={open === p.id} onClick={() => { setOpen(p.id); setEdit(null); setMs(null) }}>
                      <Title>{p.name}</Title>{gl && <Muted style={{ fontSize: 13 }}><GoalChip goal={gl} /></Muted>}
                      <Muted style={{ fontSize: 13 }}>{[AREA_LABEL[p.area ?? 'general'], p.due_date && `due ${fmtDate(p.due_date)}`, p.priority ? PRIORITY[p.priority] : null].filter(Boolean).join(' · ')}</Muted>
                      <ProgressBar value={g.value} height={6} /><Muted style={{ fontSize: 12 }}>{g.done}/{g.total} tasks{g.total ? ` · ${pct(g.value)}` : ''}</Muted>
                    </Card> })}</Lane> })}</Board>)}
          </div>
          {ms ? <MilestonePane edit={ms} onDone={() => setMs(null)} />
            : edit ? <DetailPanel title={edit === 'new' ? 'New project' : 'Edit project'} onClose={() => setEdit(null)}><ProjectForm key={edit === 'new' ? 'new' : edit.id} p={edit === 'new' ? null : edit} onDone={() => setEdit(null)} /></DetailPanel>
            : sel ? <ProjectDetail key={sel.id} p={sel} onEdit={() => setEdit(sel)} onClose={() => setOpen(null)} onMilestone={setMs} /> : null}
        </SplitPane></GridFull>
      </PageGrid>
    </PanelState>
  )
}
function ProjectForm({ p, goalId, onDone }: { p: Project | null; goalId?: string; onDone: () => void }) {
  const actions = usePlannerActions(); const { tasks, goals, config } = useData()
  const [f, setF] = useState({ name: p?.name ?? '', area: p ? (p.area ?? '') : (config.defaultArea ?? ''), goal: p ? (p.goal_id ?? '') : (goalId ?? ''), status: p?.status ?? 'active', priority: p?.priority ?? 0, start: p?.start_date ?? '', due: p?.due_date ?? '', note: p?.note ?? '' })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))
  return (
    <Form style={{ padding: 0 }} onSubmit={(e) => { e.preventDefault()
      if (f.start && f.due && f.due < f.start) return void toast.error('The timeline ends before it starts.')
      return run(actions.saveProject({ ...(p ?? {}), name: f.name.trim(), area: (f.area || null) as Area | null, goal_id: f.goal || null, status: f.status as ProjectStatus, priority: f.priority, start_date: f.start || null, due_date: f.due || null, note: f.note.trim() || null }).then(onDone)) }}>
      <Field>Name<Input value={f.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Field>
      {config.goals && <Field>Goal<Select value={f.goal} onChange={(v) => set('goal', String(v))} options={[{ value: '', label: 'None' }, ...goals.map((g) => ({ value: g.id, label: g.name }))]} /></Field>}
      <Row><Field style={{ flex: 1 }}>Area<Select value={f.area} onChange={(v) => set('area', String(v) as Area | '')} options={areaOpts} /></Field>
        <Field style={{ flex: 1 }}>Status<Select value={f.status} onChange={(v) => set('status', v as ProjectStatus)} options={PROJECT_STATUSES.map((s) => ({ value: s, label: cap(s) }))} /></Field></Row>
      <Field>Priority<Select value={String(f.priority)} onChange={(v) => set('priority', Number(v))} options={prioOpts} /></Field>
      <Row><Field style={{ flex: 1 }}>Start<Input type="date" value={f.start} onChange={(e) => set('start', e.target.value)} /></Field><Field style={{ flex: 1 }}>End<Input type="date" value={f.due} onChange={(e) => set('due', e.target.value)} /></Field></Row>
      <Field>Summary<Input value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="What does done look like?" /></Field>
      <Row>{p && <Button type="button" variant="ghost" onClick={() => { const n = tasks.filter((t) => t.project_id === p.id).length; if (!window.confirm(`Delete “${p.name}”?`)) return; const keep = n === 0 || !window.confirm(`Also delete its ${n} tasks?\nOK = delete them, Cancel = keep them.`); void run(actions.deleteProject({ id: p.id, keepTasks: keep }).then(onDone)) }}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!f.name.trim()}>Save</Button></Row>
    </Form>
  )
}
function ProjectDetail({ p, onEdit, onClose, onMilestone }: { p: Project; onEdit: () => void; onClose: () => void; onMilestone: (e: MsEdit) => void }) {
  const { tasks, goals, milestones, config } = useData(); const actions = usePlannerActions()
  const mine = tasks.filter((x) => x.project_id === p.id && !x.parent_id).sort(byDue); const g = projectProgress(p, tasks)
  const goal = config.goals ? goals.find((x) => x.id === p.goal_id) : undefined
  const ms = milestoneViews(milestones, tasks).filter((m) => m.project_id === p.id)
  return (
    <DetailPanel title={p.name} onClose={onClose} actions={<Button size="sm" variant="ghost" onClick={onEdit}><Pencil size={14} /> Edit</Button>}>
      {goal && <Muted><GoalChip goal={goal} /></Muted>}
      {p.note && <Muted>{p.note}</Muted>}
      <div><ProgressBar value={g.value} height={8} /><Muted style={{ fontSize: 13 }}>{g.done}/{g.total} tasks done</Muted></div>
      <Row><Select value={p.status} onChange={(v) => run(actions.saveProject({ ...p, status: v as ProjectStatus }))} options={PROJECT_STATUSES.map((s) => ({ value: s, label: cap(s) }))} />
        <Button size="sm" variant="outline" onClick={() => run(actions.saveProject({ ...p, archived: !p.archived }).then(onClose))}>{p.archived ? 'Restore' : 'Archive'}</Button></Row>
      {config.milestones && <><Row><Eyebrow>Milestones</Eyebrow><Spacer /><Button size="sm" variant="ghost" onClick={() => onMilestone({ milestone: null, goalId: p.goal_id, projectId: p.id })}><Plus size={14} /> Add</Button></Row>
        {ms.length === 0 ? <Muted>No milestones yet.</Muted> : <MilestoneLine items={ms} onEdit={(m) => onMilestone({ milestone: m })} />}</>}
      <Eyebrow>Tasks</Eyebrow>
      <QuickAdd placeholder={`Add to ${p.name} and press Enter`} onAdd={(title) => actions.saveTask({ title, project_id: p.id, area: p.area })} />
      {mine.length === 0 && <Muted>No tasks yet.</Muted>}
      {mine.map((x) => <ListRow key={x.id}><Check checked={!!x.done_at} aria-label={`Mark ${x.title} done`} onChange={(e) => run(actions.setDone({ task: x, doneNow: e.target.checked }))} /><RowMain><Title style={x.done_at ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>{x.title}</Title></RowMain></ListRow>)}
    </DetailPanel>
  )
}

// ── Goals ───────────────────────────────────────────────────────────────────────────────────────
const Cards = styled.div`display:grid;gap:${({ theme }) => theme.spacing[3]};grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));align-items:start;`
const GoalCard = styled.article<{ $on?: boolean }>`
  display:flex;flex-direction:column;gap:10px;min-width:0;padding:16px;border-radius:${({ theme }) => theme.radii.lg};
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme, $on }) => ($on ? theme.color.ring : theme.color.border)};
`
export function GoalsPage({ go }: { go: (s: string) => void }) {
  const { tasks, projects, goals, milestones, config, loading, error } = useData()
  const [area, setArea] = useState('all'); const [edit, setEdit] = useState<Goal | 'new' | null>(null); const [open, setOpen] = useState<string | null>(null); const [ms, setMs] = useState<MsEdit | null>(null)
  useAddDefault(() => { setMs(null); setEdit('new') })
  const all = goalViews(goals, milestones, tasks, projects, config.milestones)
  const live = all.filter((g) => !g.over && matches(area, g.area))
  const sel = all.find((g) => g.id === open)
  const show = (id: string) => { setOpen(id); setEdit(null); setMs(null) }
  return (
    <PanelState loading={loading} error={error} rows={8}>
      <PageGrid>
        <GridFull><PageHead title="Goals" subtitle="Outcomes, the milestones on the way and the work behind them" actions={<>
          <FilterSelect aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}>{areaFilterOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</FilterSelect>
          <ArchiveLink go={go} />
          <Button onClick={() => { setMs(null); setEdit('new') }}><Plus size={14} /> New goal</Button></>} /></GridFull>
        <GridFull><SplitPane $right={440} $open={!!sel || !!edit || !!ms}>
          <div>
            {live.length === 0 ? <EmptyState icon={<Target />} title="No goals yet" description="A goal is an outcome you want, with a date to reach it by." action={<Button onClick={() => setEdit('new')}>New goal</Button>} /> : (
              <Cards>{live.map((g) => <GoalCard key={g.id} $on={open === g.id}>
                <Row><Dot $c={catColor(g)} /><NameBtn type="button" style={{ flex: 1, minWidth: 0 }} onClick={() => show(g.id)}>{g.name}</NameBtn>{g.status === 'paused' && <Pill $tone="warn">Paused</Pill>}</Row>
                <Muted style={{ fontSize: 13 }}>{[AREA_LABEL[g.area ?? 'general'], g.target_date && `target ${fmtDate(g.target_date)}`, g.priority ? PRIORITY[g.priority] : null].filter(Boolean).join(' · ')}</Muted>
                <ProgressBar value={g.progress} height={8} />
                <Muted style={{ fontSize: 13 }}>{[pct(g.progress), g.milestones.length && `${g.milestonesDone}/${g.milestones.length} milestones`, `${g.projects.length} project${g.projects.length === 1 ? '' : 's'}`, `${g.open} open task${g.open === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}</Muted>
                {config.milestones && g.milestones.length > 0 && <MilestoneLine items={g.milestones.slice(0, 4)} onEdit={(m) => { setOpen(g.id); setEdit(null); setMs({ milestone: m }) }} />}
              </GoalCard>)}</Cards>)}
          </div>
          {ms ? <MilestonePane edit={ms} onDone={() => setMs(null)} />
            : edit ? <DetailPanel title={edit === 'new' ? 'New goal' : 'Edit goal'} onClose={() => setEdit(null)}><GoalForm key={edit === 'new' ? 'new' : edit.id} goal={edit === 'new' ? null : edit} onDone={() => setEdit(null)} /></DetailPanel>
            : sel ? <GoalDetail key={sel.id} goal={sel} onEdit={() => setEdit(goals.find((g) => g.id === sel.id) ?? null)} onClose={() => setOpen(null)} onMilestone={setMs} /> : null}
        </SplitPane></GridFull>
      </PageGrid>
    </PanelState>
  )
}
function GoalForm({ goal, onDone }: { goal: Goal | null; onDone: () => void }) {
  const actions = usePlannerActions(); const { config } = useData()
  const [f, setF] = useState({ name: goal?.name ?? '', area: goal ? (goal.area ?? '') : (config.defaultArea ?? ''), color: goal?.color ?? 'teal', status: (goal?.status ?? 'active') as GoalStatus, priority: goal?.priority ?? 0, target: goal?.target_date ?? '', note: goal?.note ?? '' })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))
  return (
    <Form style={{ padding: 0 }} onSubmit={(e) => { e.preventDefault(); return run(actions.saveGoal({ ...(goal ?? {}), name: f.name.trim(), area: (f.area || null) as Area | null, color: f.color, status: f.status, priority: f.priority, target_date: f.target || null, note: f.note.trim() || null }).then(onDone)) }}>
      <Field>Goal<Input value={f.name} onChange={(e) => set('name', e.target.value)} autoFocus={!goal} placeholder="What do you want to be true?" /></Field>
      <Row><Field style={{ flex: 1 }}>Area<Select value={f.area} onChange={(v) => set('area', String(v) as Area | '')} options={areaOpts} /></Field>
        <Field style={{ flex: 1 }}>Status<Select value={f.status} onChange={(v) => set('status', v as GoalStatus)} options={Object.entries(GOAL_STATUS_LABELS).map(([value, label]) => ({ value, label }))} /></Field></Row>
      <Row><Field style={{ flex: 1 }}>Target date<Input type="date" value={f.target} onChange={(e) => set('target', e.target.value)} /></Field>
        <Field style={{ flex: 1 }}>Priority<Select value={String(f.priority)} onChange={(v) => set('priority', Number(v))} options={prioOpts} /></Field></Row>
      <Field>Colour<Select value={f.color} onChange={(v) => set('color', String(v))} options={TINTS.map((c) => ({ value: c, label: cap(c) }))} /></Field>
      <Field>Why it matters<Input value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
      <Row>{goal && <Button type="button" variant="ghost" onClick={() => { if (window.confirm(`Delete “${goal.name}” and its milestones? Projects and tasks stay.`)) void run(actions.deleteGoal(goal.id).then(onDone)) }}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!f.name.trim()}>Save</Button></Row>
    </Form>
  )
}
function GoalDetail({ goal, onEdit, onClose, onMilestone }: { goal: GoalView; onEdit: () => void; onClose: () => void; onMilestone: (e: MsEdit) => void }) {
  const { tasks, goals, config } = useData(); const actions = usePlannerActions(); const [newProject, setNewProject] = useState(false)
  const row = goals.find((g) => g.id === goal.id)
  const mine = tasks.filter((t) => t.goal_id === goal.id && !t.parent_id && !t.done_at).sort(byDue)
  return (
    <DetailPanel title={goal.name} onClose={onClose} actions={<Button size="sm" variant="ghost" onClick={onEdit}><Pencil size={14} /> Edit</Button>}>
      {goal.note && <Muted>{goal.note}</Muted>}
      <div><ProgressBar value={goal.progress} height={8} /><Muted style={{ fontSize: 13 }}>{pct(goal.progress)}{goal.target_date ? ` · target ${fmtDate(goal.target_date)}` : ''}</Muted></div>
      {row && <Row><Select value={row.status} onChange={(v) => run(actions.saveGoal({ ...row, status: v as GoalStatus }))} options={Object.entries(GOAL_STATUS_LABELS).map(([value, label]) => ({ value, label }))} />
        <Button size="sm" variant="outline" onClick={() => run(actions.saveGoal({ ...row, archived: true }).then(onClose))}>Archive</Button></Row>}
      {config.milestones && <><Row><Eyebrow>Milestones</Eyebrow><Spacer /><Button size="sm" variant="ghost" onClick={() => onMilestone({ milestone: null, goalId: goal.id })}><Plus size={14} /> Add</Button></Row>
        {goal.milestones.length === 0 ? <Muted>No milestones yet. Add the checkpoints on the way.</Muted> : <MilestoneLine items={goal.milestones} onEdit={(m) => onMilestone({ milestone: m })} />}</>}
      <Row><Eyebrow>Projects</Eyebrow><Spacer /><Button size="sm" variant="ghost" onClick={() => setNewProject((v) => !v)}><Plus size={14} /> {newProject ? 'Close' : 'Add'}</Button></Row>
      {newProject && <ProjectForm p={null} goalId={goal.id} onDone={() => setNewProject(false)} />}
      {goal.projects.length === 0 && !newProject && <Muted>No projects yet.</Muted>}
      {goal.projects.map((p) => { const g = projectProgress(p, tasks); return <ListRow key={p.id}><RowMain><Title>{p.name}</Title><ProgressBar value={g.value} height={4} /><Muted style={{ fontSize: 13 }}>{g.done}/{g.total} tasks</Muted></RowMain></ListRow> })}
      <Eyebrow>Open tasks</Eyebrow>
      <QuickAdd placeholder="Add a task to this goal and press Enter" onAdd={(title) => actions.saveTask({ title, goal_id: goal.id, area: goal.area })} />
      {mine.map((x) => <ListRow key={x.id}><Check checked={false} aria-label={`Mark ${x.title} done`} onChange={() => run(actions.setDone({ task: x, doneNow: true }))} /><RowMain><Title>{x.title}</Title></RowMain></ListRow>)}
    </DetailPanel>
  )
}

// ── Milestones ──────────────────────────────────────────────────────────────────────────────────
export function MilestonesPage() {
  const { tasks, projects, goals, milestones, config, loading, error } = useData()
  const [edit, setEdit] = useState<MsEdit | null>(null); const [showDone, setShowDone] = useState(false)
  useAddDefault(() => setEdit({ milestone: null }))
  const all = milestoneViews(milestones, tasks).filter((m) => showDone || m.done_at === null)
  const groups = config.goals
    ? [...[...goals].sort((a, b) => a.sort_order - b.sort_order).map((g) => ({ key: g.id, goal: g as Goal | null, items: all.filter((m) => m.goal_id === g.id) })), { key: 'none', goal: null, items: all.filter((m) => !goals.some((g) => g.id === m.goal_id)) }].filter((g) => g.items.length > 0)
    : all.length ? [{ key: 'all', goal: null, items: all }] : []
  const pname = (m: MilestoneView) => projects.find((p) => p.id === m.project_id)?.name
  return (
    <PanelState loading={loading} error={error} rows={8}>
      <PageGrid>
        <GridFull><PageHead title="Milestones" subtitle="Dated checkpoints, grouped by goal" actions={<>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />Show done</label>
          <Button onClick={() => setEdit({ milestone: null })}><Plus size={14} /> New milestone</Button></>} /></GridFull>
        <GridFull><SplitPane $right={420} $open={!!edit}>
          <div>
            {groups.length === 0 ? <EmptyState icon={<Flag />} title="No open milestones" description="A milestone is a dated checkpoint on the way to a goal." action={<Button onClick={() => setEdit({ milestone: null })}>New milestone</Button>} />
              : <Cards>{groups.map((g) => <Panel key={g.key} span={0} title={g.goal ? <GoalChip goal={g.goal} /> : config.goals ? 'No goal' : 'All milestones'} subtitle={g.goal?.target_date ? `target ${fmtDate(g.goal.target_date)}` : undefined}
                actions={<Button size="sm" variant="ghost" aria-label={`Add milestone${g.goal ? ` to ${g.goal.name}` : ''}`} onClick={() => setEdit({ milestone: null, goalId: g.goal?.id })}><Plus size={14} /></Button>}>
                <MilestoneLine items={g.items} onEdit={(m) => setEdit({ milestone: m })} context={pname} /></Panel>)}</Cards>}
          </div>
          {edit ? <MilestonePane edit={edit} onDone={() => setEdit(null)} /> : null}
        </SplitPane></GridFull>
      </PageGrid>
    </PanelState>
  )
}

// ── Archive ─────────────────────────────────────────────────────────────────────────────────────
export function ArchivePage() {
  const { tasks, projects, goals, config, loading, error } = useData(); const actions = usePlannerActions(); const [more, setMore] = useState(false)
  const ps = projects.filter((p) => p.archived || p.status === 'done' || p.status === 'canceled')
  const gs = config.goals ? goals.filter((g) => g.archived || g.status === 'done' || g.status === 'canceled') : []
  const done = tasks.filter((t) => t.done_at && !t.parent_id).sort((a, b) => (b.done_at ?? 0) - (a.done_at ?? 0)); const shown = more ? done : done.slice(0, 20)
  const reopen = <S extends string>(s: S) => (s === 'done' || s === 'canceled' ? 'active' : s)
  return (
    <PanelState loading={loading} error={error} rows={6}>
      <PageGrid>
        <GridFull><PageHead title="Archive" subtitle="Restore anything you need again" /></GridFull>
        {!ps.length && !gs.length && !done.length && <Panel span={12} title="Archived items"><PanelState empty scene="planner" emptyTitle="Nothing archived" emptyHint="Finished goals and projects and completed tasks collect here.">{null}</PanelState></Panel>}
        {gs.length > 0 && <Panel span={4} title="Goals" subtitle={`${gs.length}`}>{gs.map((g) => <ListRow key={g.id}><RowMain><Title>{g.name}</Title><Muted>{GOAL_STATUS_LABELS[g.status]}</Muted></RowMain><Button size="sm" variant="ghost" onClick={() => run(actions.saveGoal({ ...g, archived: false, status: reopen(g.status) as GoalStatus }))}>Restore</Button></ListRow>)}</Panel>}
        {ps.length > 0 && <Panel span={4} title="Projects" subtitle={`${ps.length}`}>{ps.map((p) => <ListRow key={p.id}><RowMain><Title>{p.name}</Title><Muted>{p.status}</Muted></RowMain><Button size="sm" variant="ghost" onClick={() => run(actions.saveProject({ ...p, archived: false, status: reopen(p.status) as ProjectStatus }))}>Restore</Button></ListRow>)}</Panel>}
        {done.length > 0 && <Panel span={4} title="Completed tasks" subtitle={`${done.length}`}>{shown.map((t) => <ListRow key={t.id}><RowMain><Title>{t.title}</Title></RowMain><Button size="sm" variant="ghost" onClick={() => run(actions.setDone({ task: t, doneNow: false }))}>Not done</Button></ListRow>)}
          {done.length > shown.length && <ListRow><Button variant="ghost" onClick={() => setMore(true)}>Show more</Button></ListRow>}</Panel>}
      </PageGrid>
    </PanelState>
  )
}
