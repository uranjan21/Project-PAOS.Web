import { useState } from 'react'
import { toast } from 'sonner'
import styled, { css } from 'styled-components'
import { Apple, Dumbbell, Flame, History as HistoryIcon, ListChecks } from '@ct/shared/icons'
import { Check, ChevronLeft, ChevronRight, Minus, Trash2, Play, Plus } from 'lucide-react'
import { AreaTasks } from './areaTasks'
import { useToday } from '@ct/shared/hooks/useToday'
import { Button, EmptyState, IconButton, Input, ProgressBar, Select, SegmentedControl, Sheet } from '@ledgr/ui'
import { BodyCard, Dim, Name, Flex, Grow, Actions, Spread, Hero, KpiStrip, KpiTile, Line, SheetForm, FieldLabel, ListCard, Main, MacroLine, Note, Page, PageTitle, Pill, Section, Sub, TextAction, Thumb, Tick, ItemRow, ItemStack, Label } from './phoneUi'
import { Field, Form, GridFull, Muted, Panel, Row, Spacer, Stack } from './ui'
import { DataTable, LineChart, PanelState, SearchField, Toolbar, type Col } from './desk'
import { useAddDefault } from './add'
import { errorText } from '@ct/shared/lib/utils'
import { loadError } from './data'
import {
  BODY_LABEL, DEFAULT_TARGETS, EXERCISE_KINDS, ROUTINES, SLOTS, WEEKDAYS, addDays, currentStreak, displaySlot, fmtMin, isDone, isScheduledOn, longestStreak, macros, parseDays, scheduleLabel, setVolume, startOfWeek, todayKey,
  useBodyMetrics, useExercises, useFoods, useHabitLogs, useHabits, useHealthActions, useMeals, usePlanItems, usePlans, useSchedule, useSessions, useSets,
  type BodyKind, type Exercise, type ExerciseKind, type Food, type Habit, type HabitLog, type HabitSchedule, type Meal, type MealSlot, type Routine, type Session, type WorkoutPlan,
} from './health'

const run = async (p: Promise<unknown>) => { try { await p } catch (e) { toast.error(errorText(e)) } }
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const num = (s: string) => { const n = parseFloat(s); return Number.isFinite(n) ? n : null }
const r1 = (n: number) => Math.round(n * 10) / 10
const dateLabel = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) }

function useAll() {
  const a = { exercises: useExercises(), plans: usePlans(), items: usePlanItems(), schedule: useSchedule(), sessions: useSessions(), sets: useSets(), foods: useFoods(), meals: useMeals(), habits: useHabits(), logs: useHabitLogs(), body: useBodyMetrics() }
  const list = Object.values(a)
  return {
    exercises: a.exercises.data ?? [], plans: (a.plans.data ?? []).filter((p) => !p.archived).sort((x, y) => x.sort_order - y.sort_order), items: a.items.data ?? [], schedule: a.schedule.data ?? [], sessions: a.sessions.data ?? [], sets: a.sets.data ?? [],
    foods: a.foods.data ?? [], meals: a.meals.data ?? [], habits: (a.habits.data ?? []).filter((h) => !h.archived).sort((x, y) => x.sort_order - y.sort_order), logs: a.logs.data ?? [], body: a.body.data ?? [],
    loading: list.some((x) => x.isLoading), error: loadError(list),
  }
}
function Gate({ d, children }: { d: ReturnType<typeof useAll>; children: React.ReactNode }) {
  return <PanelState loading={d.loading} error={d.error} rows={8}>{children}</PanelState>
}
const countsFor = (logs: { habit_id: string; date: string; count: number }[], id: string) => new Map(logs.filter((l) => l.habit_id === id).map((l) => [l.date, l.count]))

// ── Overview ────────────────────────────────────────────────────────────────────────────────────
export function HealthOverview({ go }: { go: (s: string) => void }) {
  const d = useAll(); const actions = useHealthActions()
  const [routine, setRoutine] = useState<Routine>(new Date().getHours() < 12 ? 'morning' : 'evening')
  const today = useToday()
  const starting = false
  return <Gate d={d}>{(() => {
    const sched = d.schedule.find((s) => s.weekday === new Date().getDay()); const plan = d.plans.find((p) => p.id === sched?.plan_id)
    const todays = d.sessions.filter((s) => s.started_at >= new Date(today + 'T00:00').getTime() && s.started_at < new Date(addDays(today, 1) + 'T00:00').getTime())
    const open = d.sessions.find((s) => !s.ended_at); const finished = todays.find((s) => s.ended_at)
    const eaten = macros(d.meals.filter((m) => m.date === today && !m.planned)); const weight = d.body.filter((b) => b.kind === 'weight').sort((a, b) => b.date.localeCompare(a.date))[0]
    const hs = d.habits.filter((h) => (h.routine === routine) && isScheduledOn(h, today))
    const dueHabits = d.habits.filter((h) => isScheduledOn(h, today))
    const doneHabits = dueHabits.filter((h) => isDone(d.logs.find((l) => l.habit_id === h.id && l.date === today)?.count, h.target)).length
    const heroTitle = open ? open.name : finished ? finished.name : plan ? plan.name : 'Rest day'
    const heroLine = open ? 'In progress' : finished ? `Done · ${fmtMin(Math.max(1, Math.round(((finished.ended_at ?? finished.started_at) - finished.started_at) / 60000)))}` : plan ? (sched?.time ? `Planned for ${sched.time}` : 'Planned for today') : 'Nothing scheduled. Recover well.'
    return (
      <Page>
        <PageTitle title="Overview" subtitle="Today at a glance" action={<Button disabled={starting} onClick={() => go('workouts')}>{open ? 'Resume workout' : finished ? 'View workout' : plan ? 'Start workout' : 'Start a workout'}</Button>} />
        <KpiStrip>
          <KpiTile label={open ? 'Workout in progress' : finished ? 'Today’s workout · done' : 'Today’s workout'} value={heroTitle} sub={heroLine} onClick={() => go('workouts')} />
          <KpiTile label="Calories" value={`${Math.round(eaten.kcal)} kcal`} sub={`of ${DEFAULT_TARGETS.kcal.toLocaleString('en-IN')} target`} ring={eaten.kcal / DEFAULT_TARGETS.kcal} onClick={() => go('diet')} />
          <KpiTile label="Habits" value={`${doneHabits}/${dueHabits.length}`} sub="done today" ring={dueHabits.length ? doneHabits / dueHabits.length : 0} onClick={() => go('habits')} />
          <KpiTile label="Weight" value={weight ? `${weight.value} kg` : '–'} sub={weight ? dateLabel(weight.date) : 'Log it in Body'} onClick={() => go('body')} />
        </KpiStrip>
        <Section title="Routine" subtitle="Habits due today" span={6}>
          <SegmentedControl value={routine} onChange={(v) => setRoutine(v as Routine)} options={[{ value: 'morning', label: 'Morning' }, { value: 'evening', label: 'Evening' }]} />
          {hs.length === 0
            ? <BodyCard><Note>{`Nothing in your ${routine} routine today.`}</Note><div><Button variant="secondary" onClick={() => go('habits')}>Add a habit</Button></div></BodyCard>
            : <ListCard>{hs.map((h) => <HabitLine key={h.id} h={h} logs={d.logs} actions={actions} />)}</ListCard>}
        </Section>
        <Section title="Meals" subtitle="Eaten against your targets" span={6} action={<TextAction onClick={() => go('diet')}>Diet</TextAction>}>
          <BodyCard onClick={() => go('diet')} style={{ cursor: 'pointer' }}>
            <MacroLine label="Calories" value={eaten.kcal} target={DEFAULT_TARGETS.kcal} unit="kcal" />
            <MacroLine label="Protein" value={eaten.proteinG} target={DEFAULT_TARGETS.proteinG} unit="g" />
            <MacroLine label="Carbs" value={eaten.carbsG} target={DEFAULT_TARGETS.carbsG} unit="g" />
            <MacroLine label="Fat" value={eaten.fatG} target={DEFAULT_TARGETS.fatG} unit="g" />
          </BodyCard>
        </Section>
        <AreaTasks area="health" />
      </Page>
    )
  })()}</Gate>
}

function HabitLine({ h, logs, actions, subtitle, onOpen, dim }: { h: Habit; logs: { id: string; habit_id: string; date: string; count: number; created_at: number; updated_at: number; deleted_at: number | null }[]; actions: ReturnType<typeof useHealthActions>; subtitle?: string; onOpen?: () => void; dim?: boolean }) {
  const today = todayKey(); const existing = logs.find((l) => l.habit_id === h.id && l.date === today); const count = existing?.count ?? 0
  const set = (c: number) => run(actions.setHabitCount({ habit_id: h.id, date: today, count: c, existing }))
  const done = isDone(count, h.target); const multi = h.target > 1
  return (
    <Line $click={!!onOpen} $dim={dim} onClick={onOpen}>
      <Thumb><ListChecks /></Thumb>
      <Main><Name style={{ textDecoration: done && !multi ? 'line-through' : 'none' }}>{h.name}</Name>{(subtitle ?? (multi && h.unit ? h.unit : '')) ? <Sub>{subtitle ?? h.unit}</Sub> : null}</Main>
      <Tick $done={done} aria-label={multi ? `${h.name}: ${count} of ${h.target}. Add one` : done ? `Untick ${h.name}` : `Tick ${h.name}`}
        onClick={(e) => { e.stopPropagation(); multi ? set(count >= h.target ? 0 : count + 1) : set(done ? 0 : 1) }}>
        {multi ? `${count}/${h.target}` : done ? <Check /> : null}
      </Tick>
    </Line>
  )
}

// ── Workouts ────────────────────────────────────────────────────────────────────────────────────
export function WorkoutsPage() {
  const d = useAll(); const actions = useHealthActions()
  const [edit, setEdit] = useState<WorkoutPlan | 'new' | null>(null); const [day, setDay] = useState<number | null>(null); const [sess, setSess] = useState<string | null>(null)
  async function start(plan: WorkoutPlan | null) {
    try {
      const id = crypto.randomUUID(); const t = Date.now()
      await actions.saveSession({ id, plan_id: plan?.id ?? null, name: plan?.name ?? 'Workout', started_at: t, created_at: t, deleted_at: null } as never)
      if (plan) {
        for (const it of d.items.filter((i) => i.plan_id === plan.id).sort((a, b) => a.sort_order - b.sort_order)) {
          const reps = parseInt(it.reps ?? '', 10)
          for (let i = 0; i < it.sets; i++) await actions.saveSet({ session_id: id, exercise_id: it.exercise_id, set_index: i, reps: Number.isFinite(reps) ? reps : null, weight_kg: it.weight_kg })
        }
      }
      setSess(id)
    } catch (e) { toast.error(errorText(e)) }
  }
  return <Gate d={d}>{(() => {
    const open = d.sessions.find((s) => !s.ended_at); const hist = d.sessions.filter((s) => s.ended_at).sort((a, b) => b.started_at - a.started_at)
    const order = [1, 2, 3, 4, 5, 6, 0]; const todayWd = new Date().getDay()
    const vol = (id: string) => Math.round(d.sets.filter((x) => x.session_id === id).reduce((a, x) => a + setVolume(x), 0))
    return (
      <Page>
        <PageTitle title="Workouts" subtitle="Plans and history" action={<Button onClick={() => setEdit('new')}><Plus size={14} /> New plan</Button>} />
        <KpiStrip>
          <KpiTile label={open ? 'Workout in progress' : 'Today'} value={open ? open.name : (d.plans.find((p) => p.id === d.schedule.find((s) => s.weekday === todayWd)?.plan_id)?.name ?? 'Rest day')} sub={open ? 'Tap to resume' : 'Planned for today'} onClick={open ? () => setSess(open.id) : undefined} />
          <KpiTile label="Plans" value={String(d.plans.length)} sub={`${d.schedule.filter((s) => s.plan_id).length} days scheduled`} />
          <KpiTile label="Workouts done" value={String(hist.length)} sub={hist[0] ? `last ${dateLabel(todayKeyOf(hist[0].started_at))}` : 'None yet'} />
        </KpiStrip>
        <Panel span={12} title="This week" subtitle="Click a day to set its plan and time">
          <WeekGrid>{order.map((w) => { const s = d.schedule.find((x) => x.weekday === w); const p = d.plans.find((x) => x.id === s?.plan_id); const isToday = w === todayWd
            return <DayCard key={w} type="button" $today={isToday} $on={!!p} aria-label={`${WEEKDAYS[w]}: ${p ? p.name : 'Rest day'}. Change`} onClick={() => setDay(w)}>
              <DayName $today={isToday}>{isToday ? 'Today' : WEEKDAYS[w]}</DayName>
              <strong>{p ? p.name : <Sub>Rest day</Sub>}</strong>
              <Sub>{s?.time ?? (p ? 'Any time' : ' ')}</Sub>
            </DayCard> })}</WeekGrid>
        </Panel>
        <Panel span={5} title="Plans" actions={!open ? <Button size="sm" variant="secondary" onClick={() => start(null)}>Start empty workout</Button> : undefined}>
          {d.plans.length === 0 ? <EmptyState icon={<Dumbbell />} title="No plans yet" description="Make a plan like “Push day” with exercises, sets and reps, then put it on your week." action={<Button onClick={() => setEdit('new')}>Create a plan</Button>} /> : (
            <ItemStack>{d.plans.map((p) => { const its = d.items.filter((i) => i.plan_id === p.id).sort((a, b) => a.sort_order - b.sort_order)
              return <ItemRow key={p.id} $click tabIndex={0} onClick={() => setEdit(p)} onKeyDown={(e) => e.key === 'Enter' && setEdit(p)}>
                <Thumb><Dumbbell /></Thumb>
                <Main><Name>{p.name}</Name><Sub>{its.length === 0 ? 'No exercises yet' : its.map((i) => d.exercises.find((x) => x.id === i.exercise_id)?.name ?? 'Exercise').join(', ')}</Sub></Main>
                <IconButton aria-label={`Start ${p.name}`} onClick={(e) => { e.stopPropagation(); open ? setSess(open.id) : start(p) }}><Play size={16} /></IconButton>
              </ItemRow> })}</ItemStack>)}
        </Panel>
        <Panel span={7} flush title="Session history" subtitle={`${hist.length} finished`}>
          <DataTable ariaLabel="Workout history" rows={hist} id={(s) => s.id} onOpen={(s) => setSess(s.id)} minWidth={520}
            empty={<div style={{ padding: 16 }}><EmptyState icon={<HistoryIcon />} title="No finished workouts yet" description="Finished workouts show up here with their time and volume." /></div>}
            cols={[
              { key: 'date', header: 'Date', width: '120px', sort: (a, b) => a.started_at - b.started_at, render: (s) => dateLabel(todayKeyOf(s.started_at)) },
              { key: 'name', header: 'Workout', grow: true, sort: (a, b) => a.name.localeCompare(b.name), render: (s) => <strong>{s.name}</strong> },
              { key: 'dur', header: 'Time', align: 'right', sort: (a, b) => ((a.ended_at ?? 0) - a.started_at) - ((b.ended_at ?? 0) - b.started_at), render: (s) => fmtMin(Math.max(1, Math.round(((s.ended_at ?? s.started_at) - s.started_at) / 60000))) },
              { key: 'sets', header: 'Sets', hideBelow: 520, align: 'right', render: (s) => d.sets.filter((x) => x.session_id === s.id).length },
              { key: 'vol', header: 'Volume', hideBelow: 440, align: 'right', sort: (a, b) => vol(a.id) - vol(b.id), render: (s) => vol(s.id) > 0 ? `${vol(s.id).toLocaleString('en-IN')} kg` : '—' },
            ] as Col<Session>[]} />
        </Panel>
        <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'New plan' : 'Plan'}>{edit && <PlanForm key={edit === 'new' ? 'new' : edit.id} plan={edit === 'new' ? null : edit} d={d} onDone={() => setEdit(null)} />}</Sheet>
        <Sheet open={day !== null} onOpenChange={(o) => !o && setDay(null)} title={day !== null ? WEEKDAYS[day] : ''}>{day !== null && <DayForm weekday={day} d={d} onDone={() => setDay(null)} />}</Sheet>
        <Sheet open={!!sess} onOpenChange={(o) => !o && setSess(null)} title="Workout">{sess && <SessionView key={sess} id={sess} d={d} onDone={() => setSess(null)} />}</Sheet>
      </Page>
    )
  })()}</Gate>
}
const WeekGrid = styled.div`display:grid;gap:10px;grid-template-columns:repeat(7,minmax(0,1fr));@media (max-width:1099px){grid-template-columns:repeat(4,minmax(0,1fr));}@media (max-width:767px){grid-template-columns:repeat(2,minmax(0,1fr));}`
const DayCard = styled.button<{ $today: boolean; $on: boolean }>`
  all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:4px;min-height:84px;padding:12px;border-radius:${({ theme }) => theme.radii.lg};
  border:1px solid ${({ theme, $today }) => ($today ? theme.color.ring : theme.color.border)};background:${({ theme, $on }) => ($on ? theme.color.sage : 'transparent')};
  &:hover{border-color:${({ theme }) => theme.color.input};} &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
`
const DayName = styled.span<{ $today: boolean }>`font-size:11px;font-weight:${({ $today }) => ($today ? 600 : 500)};color:${({ theme, $today }) => ($today ? theme.color.accentText : theme.color.mutedForeground)};`
const todayKeyOf = (t: number) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }

function DayForm({ weekday, d, onDone }: { weekday: number; d: ReturnType<typeof useAll>; onDone: () => void }) {
  const actions = useHealthActions(); const cur = d.schedule.find((s) => s.weekday === weekday)
  const [plan, setPlan] = useState(cur?.plan_id ?? ''); const [time, setTime] = useState(cur?.time ?? '')
  return <Form onSubmit={(e) => { e.preventDefault(); return run(actions.setSchedule({ weekday, plan_id: plan || null, time: plan && time ? time : null, existing: d.schedule }).then(onDone)) }}>
    <Field>Plan<Select value={plan} onChange={(v) => setPlan(String(v))} options={[{ value: '', label: 'Rest day' }, ...d.plans.map((p) => ({ value: p.id, label: p.name }))]} /></Field>
    <Field>Time<Input type="time" value={time} onChange={(e) => setTime(e.target.value)} disabled={!plan} /></Field>
    <Row><Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit">Save</Button></Row></Form>
}

function PlanForm({ plan, d, onDone }: { plan: WorkoutPlan | null; d: ReturnType<typeof useAll>; onDone: () => void }) {
  const actions = useHealthActions(); const [name, setName] = useState(plan?.name ?? ''); const [note, setNote] = useState(plan?.note ?? ''); const [add, setAdd] = useState('')
  const items = plan ? d.items.filter((i) => i.plan_id === plan.id).sort((a, b) => a.sort_order - b.sort_order) : []
  return <Form onSubmit={(e) => { e.preventDefault(); return run(actions.savePlan({ ...(plan ?? {}), name: name.trim(), note: note.trim() || null }).then(onDone)) }}>
    <Field>Name<Input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
    <Field>Note<Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    {plan && <Stack><Label>Exercises</Label>
      {items.map((it, idx) => <PlanItemRow key={it.id} it={it} name={d.exercises.find((x) => x.id === it.exercise_id)?.name ?? 'Exercise'} first={idx === 0} last={idx === items.length - 1} neighbours={[items[idx - 1], items[idx + 1]]} />)}
      <Row><div style={{ flex: 1 }}><Select value={add} onChange={(v) => setAdd(String(v))} options={[{ value: '', label: 'Add exercise…' }, ...d.exercises.sort((a, b) => a.name.localeCompare(b.name)).map((x) => ({ value: x.id, label: x.name }))]} /></div>
        <Button type="button" variant="outline" disabled={!add} onClick={() => run(actions.savePlanItem({ plan_id: plan.id, exercise_id: add, sort_order: items.length }).then(() => setAdd('')))}>Add</Button></Row></Stack>}
    <Row>{plan && <Button type="button" variant="ghost" onClick={() => run(actions.deletePlan(plan.id).then(onDone))}>Delete plan</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!name.trim()}>Save</Button></Row>
  </Form>
}
function PlanItemRow({ it, name, first, last, neighbours }: { it: import('./health').PlanItem; name: string; first: boolean; last: boolean; neighbours: (import('./health').PlanItem | undefined)[] }) {
  const actions = useHealthActions(); const [f, setF] = useState({ sets: String(it.sets), reps: it.reps ?? '', kg: it.weight_kg == null ? '' : String(it.weight_kg), rest: it.rest_sec == null ? '' : String(it.rest_sec) })
  const save = () => run(actions.savePlanItem({ ...it, sets: Math.max(1, Math.round(num(f.sets) ?? 3)), reps: f.reps.trim() || null, weight_kg: num(f.kg), rest_sec: num(f.rest) }))
  const swap = (o: import('./health').PlanItem | undefined) => o && run(Promise.all([actions.savePlanItem({ ...it, sort_order: o.sort_order }), actions.savePlanItem({ ...o, sort_order: it.sort_order })]))
  return <Stack style={{ gap: 4 }}><Row><strong style={{ flex: 1 }}>{name}</strong><Button type="button" size="sm" variant="ghost" disabled={first} onClick={() => swap(neighbours[0])}>↑</Button><Button type="button" size="sm" variant="ghost" disabled={last} onClick={() => swap(neighbours[1])}>↓</Button><Button type="button" size="sm" variant="ghost" onClick={() => run(actions.deletePlanItem(it.id))}>Remove</Button></Row>
    <Row>{(['sets', 'reps', 'kg', 'rest'] as const).map((k) => <Field key={k} style={{ flex: 1 }}>{k === 'rest' ? 'Rest s' : cap(k)}<Input value={f[k]} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} onBlur={save} /></Field>)}</Row></Stack>
}

function SessionView({ id, d, onDone }: { id: string; d: ReturnType<typeof useAll>; onDone: () => void }) {
  const actions = useHealthActions(); const s = d.sessions.find((x) => x.id === id) as Session | undefined; const [add, setAdd] = useState('')
  if (!s) return <Note>Workout not found.</Note>
  const sets = d.sets.filter((x) => x.session_id === id).sort((a, b) => a.set_index - b.set_index); const live = !s.ended_at
  const exIds = [...new Set(sets.map((x) => x.exercise_id))]; const name = (i: string) => d.exercises.find((x) => x.id === i)
  const vol = Math.round(sets.reduce((a, x) => a + setVolume(x), 0))
  return (
    <SheetForm as="div">
      <Hero eyebrow={live ? 'Workout in progress' : 'Workout'} figure={s.name} line={new Date(s.started_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
        stats={[{ label: 'Sets', value: String(sets.length) }, { label: 'Done', value: String(sets.filter((x) => x.done).length) }, { label: 'Volume', value: `${vol.toLocaleString('en-IN')} kg` }]} />
      {exIds.map((eid) => { const ex = name(eid); const mine = sets.filter((x) => x.exercise_id === eid); const cardio = ex?.kind !== 'strength'
        return <Section key={eid} title={ex?.name ?? 'Exercise'}><ListCard>
          {mine.map((st, i) => <SetRow key={st.id} st={st} idx={i} cardio={cardio} live={live} />)}
          {live && <Line><Button size="sm" variant="secondary" onClick={() => run(actions.saveSet({ session_id: id, exercise_id: eid, set_index: mine.length, reps: mine[mine.length - 1]?.reps ?? null, weight_kg: mine[mine.length - 1]?.weight_kg ?? null }))}>Add set</Button><Button size="sm" variant="ghost" onClick={() => run(actions.deleteSets(mine.map((m) => m.id)))}>Remove exercise</Button></Line>}</ListCard></Section> })}
      {live && <Flex><Grow><Select value={add} onChange={(v) => setAdd(String(v))} options={[{ value: '', label: 'Add exercise…' }, ...d.exercises.sort((a, b) => a.name.localeCompare(b.name)).map((x) => ({ value: x.id, label: x.name }))]} /></Grow>
        <Button variant="secondary" disabled={!add} onClick={() => run(actions.saveSet({ session_id: id, exercise_id: add, set_index: 0 }).then(() => setAdd('')))}>Add</Button></Flex>}
      <Actions><Button variant="ghost" onClick={() => run(actions.deleteSession(id).then(onDone))}>Delete</Button><Spread />
        {live ? <Button onClick={() => run(actions.saveSession({ ...s, ended_at: Date.now() }).then(onDone))}>Finish workout</Button> : <Button variant="secondary" onClick={() => run(actions.saveSession({ ...s, ended_at: null }))}>Reopen</Button>}</Actions>
    </SheetForm>
  )
}
function SetRow({ st, idx, cardio, live }: { st: import('./health').WSet; idx: number; cardio: boolean; live: boolean }) {
  const actions = useHealthActions()
  const [a, setA] = useState(String((cardio ? (st.duration_sec == null ? '' : st.duration_sec / 60) : st.weight_kg) ?? '')); const [b, setB] = useState(String((cardio ? (st.distance_m == null ? '' : st.distance_m / 1000) : st.reps) ?? ''))
  const save = (done = st.done) => run(actions.saveSet({ ...st, ...(cardio ? { duration_sec: num(a) == null ? null : Math.round(num(a)! * 60), distance_m: num(b) == null ? null : Math.round(num(b)! * 1000) } : { weight_kg: num(a), reps: num(b) == null ? null : Math.round(num(b)!) }), done }))
  return <Line><Dim style={{ width: 24 }}>{idx + 1}</Dim>
    <Input style={{ width: 90 }} aria-label={cardio ? 'Minutes' : 'Kilograms'} placeholder={cardio ? 'min' : 'kg'} value={a} disabled={!live} onChange={(e) => setA(e.target.value)} onBlur={() => save()} />
    <Input style={{ width: 90 }} aria-label={cardio ? 'Kilometres' : 'Reps'} placeholder={cardio ? 'km' : 'reps'} value={b} disabled={!live} onChange={(e) => setB(e.target.value)} onBlur={() => save()} />
    <Spread /><Tick $done={st.done} disabled={!live} aria-label="Done" onClick={() => save(!st.done)}>{st.done && <Check />}</Tick></Line>
}

// ── Diet ────────────────────────────────────────────────────────────────────────────────────────
const WeekCard = styled.div`display:flex;align-items:center;gap:2px;padding:4px;background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};`
const DayBtn = styled.button.attrs({ 'data-compact': true } as object)<{ $sel: boolean; $today: boolean }>`
  all:unset;box-sizing:border-box;cursor:pointer;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 0;border-radius:${({ theme }) => theme.radii.md};
  background:${({ theme, $sel }) => ($sel ? theme.color.primaryDeep : 'transparent')};background-image:${({ theme, $sel }) => ($sel ? theme.gradient.hero : 'none')};
  .w{font-size:10px;color:${({ theme, $sel }) => ($sel ? theme.color.heroMuted : theme.color.mutedForeground)};}
  .n{font-size:14px;font-weight:600;color:${({ theme, $sel, $today }) => ($sel ? theme.color.heroForeground : $today ? theme.color.primaryText : theme.color.foreground)};}
  .d{width:5px;height:5px;border-radius:99px;background:${({ theme, $today }) => ($today ? theme.color.primary : 'transparent')};}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
`
export function DietPage() {
  const d = useAll(); const actions = useHealthActions(); const today = todayKey()
  const [date, setDate] = useState(today); const [slot, setSlot] = useState<Exclude<MealSlot, 'other'> | null>(null); const [edit, setEdit] = useState<Meal | null>(null)
  return <Gate d={d}>{(() => {
    const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date), i)); const day = d.meals.filter((m) => m.date === date)
    const eaten = macros(day.filter((m) => !m.planned)); const planned = macros(day.filter((m) => m.planned)); const T = DEFAULT_TARGETS
    const future = date > today; const shown = future ? planned : eaten; const left = T.kcal - shown.kcal
    return (
      <Page>
        <PageTitle title="Diet" subtitle="Meals and targets" action={<Button onClick={() => setSlot('lunch')}><Plus size={14} /> Log food</Button>} />
        <WeekCard>
          <IconButton aria-label="Previous week" onClick={() => setDate(addDays(date, -7))}><ChevronLeft size={16} /></IconButton>
          {week.map((k) => <DayBtn key={k} $sel={k === date} $today={k === today} aria-label={k} aria-pressed={k === date} onClick={() => setDate(k)}><span className="w">{WEEKDAYS[new Date(k + 'T12:00').getDay()].slice(0, 1)}</span><span className="n">{Number(k.slice(8))}</span><span className="d" /></DayBtn>)}
          <IconButton aria-label="Next week" onClick={() => setDate(addDays(date, 7))}><ChevronRight size={16} /></IconButton>
        </WeekCard>
        <KpiStrip>
          <KpiTile ring={shown.kcal / T.kcal} label={future ? 'Planned' : date === today ? 'Eaten today' : 'Eaten'} value={`${Math.round(shown.kcal).toLocaleString('en-IN')} kcal`} deltaTone={left >= 0 ? 'good' : 'warn'} delta={left >= 0 ? `${Math.round(left).toLocaleString('en-IN')} left` : `${Math.round(-left).toLocaleString('en-IN')} over`} sub={`of ${T.kcal.toLocaleString('en-IN')}`} progress={shown.kcal / T.kcal} over={left < 0} />
          <KpiTile label="Protein" value={`${Math.round(shown.proteinG)} g`} sub={`of ${T.proteinG} g`} progress={shown.proteinG / T.proteinG} />
          <KpiTile label="Carbs" value={`${Math.round(shown.carbsG)} g`} sub={`of ${T.carbsG} g`} progress={shown.carbsG / T.carbsG} />
          <KpiTile label="Fat" value={`${Math.round(shown.fatG)} g`} sub={`of ${T.fatG} g`} progress={shown.fatG / T.fatG} />
        </KpiStrip>
        <Panel span={8} flush title="Meal log" subtitle={date === today ? 'Today' : dateLabel(date)} actions={<Flex $gap={2} $wrap>{SLOTS.map((s) => <Button key={s.value} size="sm" variant="outline" onClick={() => setSlot(s.value)}>+ {s.label}</Button>)}</Flex>}>
          <DataTable ariaLabel="Meals" rows={day} id={(m) => m.id} onOpen={(m) => setEdit(m)} minWidth={560}
            groupBy={{ key: (m) => displaySlot(m.slot), head: (k, ms) => <Flex $gap={2}><strong>{SLOTS.find((x) => x.value === k)?.label}</strong><Sub>{Math.round(ms.reduce((a, m) => a + m.kcal, 0))} kcal</Sub></Flex> }}
            empty={<div style={{ padding: 16 }}><EmptyState icon={<Apple />} title={future ? 'Nothing planned' : 'Nothing logged yet'} description="Use the + buttons above to log what you ate." /></div>}
            cols={[
              { key: 'eaten', header: '', width: '44px', render: (m) => <Tick $done={!m.planned} aria-label={m.planned ? `Mark ${m.name} as eaten` : `Move ${m.name} back to planned`} onClick={(e) => { e.stopPropagation(); void run(actions.saveMeal({ ...m, planned: !m.planned, eaten_at: m.planned ? Date.now() : null })) }}>{!m.planned && <Check />}</Tick> },
              { key: 'name', header: 'Food', grow: true, sort: (a, b) => a.name.localeCompare(b.name), render: (m) => <span style={{ opacity: m.planned ? 0.6 : 1 }}><strong>{m.name}</strong>{m.quantity !== 1 ? ` × ${m.quantity}` : ''}{m.planned ? ' · planned' : ''}</span> },
              { key: 'kcal', header: 'kcal', align: 'right', sort: (a, b) => a.kcal - b.kcal, render: (m) => Math.round(m.kcal) },
              { key: 'p', header: 'Protein', align: 'right', sort: (a, b) => a.protein_g - b.protein_g, render: (m) => `${r1(m.protein_g)} g` },
              { key: 'c', header: 'Carbs', hideBelow: 560, align: 'right', render: (m) => `${r1(m.carbs_g)} g` },
              { key: 'f', header: 'Fat', hideBelow: 560, align: 'right', render: (m) => `${r1(m.fat_g)} g` },
            ] as Col<Meal>[]} />
        </Panel>
        <Panel span={4} title="Macros" subtitle={`Targets: ${T.kcal.toLocaleString('en-IN')} kcal · ${T.proteinG} g protein`}>
          <MacroLine label="Calories" value={shown.kcal} target={T.kcal} unit="kcal" />
          <MacroLine label="Protein" value={shown.proteinG} target={T.proteinG} unit="g" />
          <MacroLine label="Carbs" value={shown.carbsG} target={T.carbsG} unit="g" />
          <MacroLine label="Fat" value={shown.fatG} target={T.fatG} unit="g" />
          <Note>Daily targets use the phone defaults; the phone keeps your own targets.</Note>
        </Panel>
        <Sheet open={!!slot} onOpenChange={(o) => !o && setSlot(null)} title="Add food">{slot && <AddFood foods={d.foods} date={date} slot={slot} onDone={() => setSlot(null)} />}</Sheet>
        <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title="Meal item">{edit && <MealEdit m={edit} onDone={() => setEdit(null)} />}</Sheet>
      </Page>
    )
  })()}</Gate>
}
function AddFood({ foods, date, slot, onDone }: { foods: Food[]; date: string; slot: MealSlot; onDone: () => void }) {
  const actions = useHealthActions(); const [food, setFood] = useState(''); const [qty, setQty] = useState('1'); const [sl, setSl] = useState(slot); const [planned, setPlanned] = useState(date > todayKey())
  const f = foods.find((x) => x.id === food); const n = num(qty) ?? 1
  return <Form onSubmit={(e) => { e.preventDefault(); if (!f) return; return run(actions.saveMeal({ date, slot: sl, food_id: f.id, name: f.name, quantity: n, kcal: f.kcal * n, protein_g: f.protein_g * n, carbs_g: f.carbs_g * n, fat_g: f.fat_g * n, planned, eaten_at: planned ? null : Date.now() }).then(onDone)) }}>
    <Field>Food<Select value={food} onChange={(v) => setFood(String(v))} options={[{ value: '', label: foods.length ? 'Choose a food…' : 'No saved foods — add one in Foods' }, ...foods.sort((a, b) => a.name.localeCompare(b.name)).map((x) => ({ value: x.id, label: `${x.name}${x.serving_label ? ` (${x.serving_label})` : ''}` }))]} /></Field>
    <Row><Field style={{ flex: 1 }}>Servings<Input value={qty} onChange={(e) => setQty(e.target.value)} /></Field><Field style={{ flex: 1 }}>Meal<Select value={sl} onChange={(v) => setSl(v as MealSlot)} options={SLOTS} /></Field></Row>
    <label><input type="checkbox" checked={planned} onChange={(e) => setPlanned(e.target.checked)} /> Planned (not eaten yet)</label>
    <Row><Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!f}>Add</Button></Row></Form>
}
function MealEdit({ m, onDone }: { m: Meal; onDone: () => void }) {
  const actions = useHealthActions(); const [qty, setQty] = useState(String(m.quantity))
  return <Form onSubmit={(e) => { e.preventDefault(); const n = num(qty) ?? m.quantity; const k = m.quantity ? n / m.quantity : 1; return run(actions.saveMeal({ ...m, quantity: n, kcal: m.kcal * k, protein_g: m.protein_g * k, carbs_g: m.carbs_g * k, fat_g: m.fat_g * k }).then(onDone)) }}>
    <Field>{m.name} — servings<Input value={qty} onChange={(e) => setQty(e.target.value)} autoFocus /></Field>
    <Row><Button type="button" variant="ghost" onClick={() => run(actions.deleteMeal(m.id).then(onDone))}>Remove</Button><Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit">Save</Button></Row></Form>
}

// ── Foods ───────────────────────────────────────────────────────────────────────────────────────
export function FoodsPage() {
  const d = useAll(); const [edit, setEdit] = useState<Food | 'new' | null>(null); const [qs, setQs] = useState('')
  const list = d.foods.filter((f) => f.name.toLowerCase().includes(qs.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  return <Gate d={d}>
    <Page>
      <PageTitle title="Foods" subtitle="Saved foods for quick logging" action={<Button onClick={() => setEdit('new')}><Plus size={14} /> New food</Button>} />
      <GridFull><Toolbar><SearchField placeholder="Search foods" aria-label="Search foods" value={qs} onChange={(e) => setQs(e.target.value)} /></Toolbar></GridFull>
      <Panel span={12} flush title="Saved foods" subtitle={`${list.length} item${list.length === 1 ? '' : 's'} · nutrition per serving`}>
        <DataTable ariaLabel="Foods" rows={list} id={(f) => f.id} onOpen={(f) => setEdit(f)} minWidth={560}
          empty={<div style={{ padding: 16 }}><EmptyState icon={<Apple />} title={qs ? 'No foods match' : 'No saved foods'} description="Save the foods you eat often to log them in one tap." action={<Button onClick={() => setEdit('new')}>New food</Button>} /></div>}
          cols={[
            { key: 'name', header: 'Food', grow: true, sort: (a, b) => a.name.localeCompare(b.name), render: (f) => <strong>{f.name}</strong> },
            { key: 'serving', header: 'Serving', hideBelow: 640, render: (f) => f.serving_label ?? <Muted>—</Muted> },
            { key: 'kcal', header: 'kcal', align: 'right', sort: (a, b) => a.kcal - b.kcal, render: (f) => Math.round(f.kcal) },
            { key: 'p', header: 'Protein', align: 'right', sort: (a, b) => a.protein_g - b.protein_g, render: (f) => `${r1(f.protein_g)} g` },
            { key: 'c', header: 'Carbs', hideBelow: 560, align: 'right', sort: (a, b) => a.carbs_g - b.carbs_g, render: (f) => `${r1(f.carbs_g)} g` },
            { key: 'f', header: 'Fat', hideBelow: 560, align: 'right', sort: (a, b) => a.fat_g - b.fat_g, render: (f) => `${r1(f.fat_g)} g` },
          ] as Col<Food>[]} />
      </Panel>
      <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'New food' : 'Food'}>{edit && <FoodForm key={edit === 'new' ? 'new' : edit.id} f={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}</Sheet>
    </Page></Gate>
}
function FoodForm({ f, onDone }: { f: Food | null; onDone: () => void }) {
  const actions = useHealthActions(); const [v, setV] = useState({ name: f?.name ?? '', serving: f?.serving_label ?? '', kcal: String(f?.kcal ?? ''), p: String(f?.protein_g ?? ''), c: String(f?.carbs_g ?? ''), f: String(f?.fat_g ?? '') })
  const set = (k: keyof typeof v, x: string) => setV((s) => ({ ...s, [k]: x }))
  return <Form onSubmit={(e) => { e.preventDefault(); return run(actions.saveFood({ ...(f ?? {}), name: v.name.trim(), serving_label: v.serving.trim() || null, kcal: num(v.kcal) ?? 0, protein_g: num(v.p) ?? 0, carbs_g: num(v.c) ?? 0, fat_g: num(v.f) ?? 0 }).then(onDone)) }}>
    <Field>Name<Input value={v.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Field>
    <Field>Serving<Input value={v.serving} onChange={(e) => set('serving', e.target.value)} placeholder="1 bowl, 100 g" /></Field>
    <Muted>Nutrition for one serving.</Muted>
    <Row>{([['kcal', 'Calories'], ['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']] as const).map(([k, l]) => <Field key={k} style={{ flex: 1 }}>{l}<Input value={v[k]} onChange={(e) => set(k, e.target.value)} /></Field>)}</Row>
    <Row>{f && <Button type="button" variant="ghost" onClick={() => run(actions.deleteFood(f.id).then(onDone))}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!v.name.trim()}>Save</Button></Row></Form>
}

// ── Exercises ───────────────────────────────────────────────────────────────────────────────────
export function ExercisesPage() {
  const d = useAll(); const [edit, setEdit] = useState<Exercise | 'new' | null>(null); const [qs, setQs] = useState('')
  const list = d.exercises.filter((x) => [x.name, x.muscle_group, x.equipment].some((v) => v?.toLowerCase().includes(qs.toLowerCase())))
  return <Gate d={d}>
    <Page>
      <PageTitle title="Exercises" subtitle="Lifts, cardio and mobility" action={<Button onClick={() => setEdit('new')}><Plus size={14} /> New exercise</Button>} />
      <GridFull><Toolbar><SearchField placeholder="Search exercises" aria-label="Search exercises" value={qs} onChange={(e) => setQs(e.target.value)} /></Toolbar></GridFull>
      <Panel span={12} flush title="Exercise library" subtitle={`${list.length} exercise${list.length === 1 ? '' : 's'}`}>
        <DataTable ariaLabel="Exercises" rows={list} id={(x) => x.id} onOpen={(x) => setEdit(x)} minWidth={520}
          empty={<div style={{ padding: 16 }}><EmptyState icon={<Dumbbell />} title={qs ? 'No exercises match' : 'No exercises'} action={<Button onClick={() => setEdit('new')}>New exercise</Button>} /></div>}
          cols={[
            { key: 'name', header: 'Exercise', grow: true, sort: (a, b) => a.name.localeCompare(b.name), render: (x) => <strong>{x.name}</strong> },
            { key: 'kind', header: 'Type', hideBelow: 420, width: '120px', sort: (a, b) => a.kind.localeCompare(b.kind), render: (x) => cap(x.kind) },
            { key: 'muscle', header: 'Muscle group', sort: (a, b) => (a.muscle_group ?? '').localeCompare(b.muscle_group ?? ''), render: (x) => x.muscle_group ?? <Muted>—</Muted> },
            { key: 'eq', header: 'Equipment', hideBelow: 560, render: (x) => x.equipment ?? <Muted>—</Muted> },
          ] as Col<Exercise>[]} />
      </Panel>
      <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'New exercise' : 'Exercise'}>{edit && <ExerciseForm key={edit === 'new' ? 'new' : edit.id} x={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}</Sheet>
    </Page></Gate>
}
function ExerciseForm({ x, onDone }: { x: Exercise | null; onDone: () => void }) {
  const actions = useHealthActions(); const [v, setV] = useState({ name: x?.name ?? '', kind: (x?.kind ?? 'strength') as ExerciseKind, muscle: x?.muscle_group ?? '', eq: x?.equipment ?? '' })
  return <Form onSubmit={(e) => { e.preventDefault(); return run(actions.saveExercise({ ...(x ?? {}), name: v.name.trim(), kind: v.kind, muscle_group: v.muscle.trim() || null, equipment: v.eq.trim() || null }).then(onDone)) }}>
    <Field>Name<Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus /></Field>
    <Field>Type<Select value={v.kind} onChange={(k) => setV({ ...v, kind: k as ExerciseKind })} options={EXERCISE_KINDS.map((k) => ({ value: k, label: cap(k) }))} /></Field>
    <Field>Muscle group<Input value={v.muscle} onChange={(e) => setV({ ...v, muscle: e.target.value })} placeholder="Chest, Back, Legs…" /></Field>
    <Field>Equipment<Input value={v.eq} onChange={(e) => setV({ ...v, eq: e.target.value })} /></Field>
    <Row>{x && <Button type="button" variant="ghost" onClick={() => run(actions.deleteExercise(x.id).then(onDone))}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!v.name.trim()}>Save</Button></Row></Form>
}

// ── Habits ──────────────────────────────────────────────────────────────────────────────────────
const ROUTINE_TITLE: Record<Routine, string> = { morning: 'Morning routine', evening: 'Evening routine', anytime: 'Anytime' }
export function HabitsPage() {
  const d = useAll(); const actions = useHealthActions(); const today = todayKey(); const [edit, setEdit] = useState<Habit | 'new' | null>(null); const [open, setOpen] = useState<string | null>(null)
  useAddDefault(() => setEdit('new'))
  const sel = d.habits.find((h) => h.id === open); const dueNow = d.habits.filter((h) => isScheduledOn(h, today))
  return <Gate d={d}>{sel ? <HabitDetail h={sel} logs={d.logs} onBack={() => setOpen(null)} onEdit={() => setEdit(sel)} /> : (
    <Page>
      <PageTitle title="Habits" subtitle="Daily routines, streaks and the last four weeks" action={<Button onClick={() => setEdit('new')}><Plus size={14} /> New habit</Button>} />
      <KpiStrip>
        <KpiTile label="Today" value={`${dueNow.filter((h) => isDone(d.logs.find((l) => l.habit_id === h.id && l.date === today)?.count, h.target)).length}/${dueNow.length}`} sub="habits done" progress={dueNow.length ? dueNow.filter((h) => isDone(d.logs.find((l) => l.habit_id === h.id && l.date === today)?.count, h.target)).length / dueNow.length : 0} />
        <KpiTile label="Active habits" value={String(d.habits.length)} sub={`${ROUTINES.map((r) => d.habits.filter((h) => h.routine === r).length).join(' · ')} (morning · evening · anytime)`} />
        <KpiTile label="Best current streak" value={`${Math.max(0, ...d.habits.map((h) => currentStreak(h, countsFor(d.logs, h.id), today)))} days`} sub={d.habits.length ? 'across all habits' : 'Add a habit to start'} />
      </KpiStrip>
      <Panel span={12} flush title="Habit grid" subtitle="Each square is a day, newest on the right. Click a habit for its detail.">
        <DataTable ariaLabel="Habits" rows={d.habits} id={(h) => h.id} onOpen={(h) => setOpen(h.id)} minWidth={640} groupBy={{ key: (h) => h.routine, head: (k) => <strong>{ROUTINE_TITLE[k as Routine]}</strong> }}
          empty={<div style={{ padding: 16 }}><EmptyState icon={<ListChecks />} title="No habits yet" description="Add a small daily habit, like a glass of water or ten pages." action={<Button onClick={() => setEdit('new')}>New habit</Button>} /></div>}
          cols={[
            { key: 'name', header: 'Habit', grow: true, sort: (a, b) => a.name.localeCompare(b.name), render: (h) => <><strong>{h.name}</strong>{!isScheduledOn(h, today) && <Sub>Not today · {scheduleLabel(h)}</Sub>}</> },
            { key: 'streak', header: 'Streak', width: '96px', align: 'right', sort: (a, b) => currentStreak(a, countsFor(d.logs, a.id), today) - currentStreak(b, countsFor(d.logs, b.id), today), render: (h) => { const n = currentStreak(h, countsFor(d.logs, h.id), today); return <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Flame size={14} />{n}</span> } },
            { key: 'heat', header: 'Last 28 days', hideBelow: 640, width: '300px', render: (h) => <Heat h={h} counts={countsFor(d.logs, h.id)} today={today} /> },
            { key: 'today', header: 'Today', width: '100px', align: 'right', render: (h) => <span onClick={(e) => e.stopPropagation()}><HabitTick h={h} logs={d.logs} actions={actions} /></span> },
          ] as Col<Habit>[]} />
      </Panel>
    </Page>)}
    <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'New habit' : 'Habit'}>{edit && <HabitForm key={edit === 'new' ? 'new' : edit.id} h={edit === 'new' ? null : edit} onDone={() => { setEdit(null); setOpen(null) }} />}</Sheet>
  </Gate>
}
function Heat({ h, counts, today }: { h: Habit; counts: Map<string, number>; today: string }) {
  const start = addDays(today, -27)
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(28,1fr)', gap: 2 }} aria-label="Last 28 days">{Array.from({ length: 28 }, (_, i) => { const k = addDays(start, i); const c = counts.get(k) ?? 0
    const st = c >= h.target ? 'done' : c > 0 ? 'part' : isScheduledOn(h, k) ? 'miss' : 'off'
    return <Cell key={k} $s={st} title={`${dateLabel(k)}: ${c}`} /> })}</div>
}
function HabitTick({ h, logs, actions }: { h: Habit; logs: { id: string; habit_id: string; date: string; count: number; created_at: number; updated_at: number; deleted_at: number | null }[]; actions: ReturnType<typeof useHealthActions> }) {
  const today = todayKey(); const existing = logs.find((l) => l.habit_id === h.id && l.date === today); const count = existing?.count ?? 0; const done = isDone(count, h.target); const multi = h.target > 1
  const set = (c: number) => run(actions.setHabitCount({ habit_id: h.id, date: today, count: c, existing }))
  return <Tick $done={done} aria-label={multi ? `${h.name}: ${count} of ${h.target}. Add one` : done ? `Untick ${h.name}` : `Tick ${h.name}`} onClick={() => { multi ? set(count >= h.target ? 0 : count + 1) : set(done ? 0 : 1) }}>{multi ? `${count}/${h.target}` : done ? <Check /> : null}</Tick>
}
type DayState = 'done' | 'part' | 'miss' | 'off' | 'future'
const cellCss = css<{ $s: DayState }>`
  aspect-ratio:1;border-radius:6px;
  background:${({ theme, $s }) => ($s === 'done' ? theme.color.primary : $s === 'part' ? theme.color.sageText : $s === 'miss' ? theme.color.sage : 'transparent')};
  opacity:${({ $s }) => ($s === 'part' ? 0.55 : 1)};border:1px solid ${({ theme, $s }) => ($s === 'off' || $s === 'future' ? theme.color.subtle : 'transparent')};
`
const Cell = styled.div<{ $s: DayState }>`${cellCss}`
/** A day in the 7-week grid: selecting it only opens it for correction. */
const DayCell = styled.button.attrs({ type: 'button', 'data-compact': true } as object)<{ $s: DayState; $picked: boolean }>`
  ${cellCss}
  padding:0;cursor:pointer;
  ${({ theme, $picked }) => ($picked ? `box-shadow:0 0 0 2px ${theme.color.foreground};` : '')}
  &:disabled{cursor:default;opacity:.4;}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:3px;}
`
const DAY_STATE: Record<DayState, string> = { done: 'done', part: 'partly done', miss: 'not done', off: 'not scheduled', future: 'to come' }
/** "3 of 8 glasses", "Done", "Not done" ("Not done yet" while the day is open), "Not scheduled". */
function dayStatus(h: Habit, count: number, date: string, open = false): string {
  if (count === 0 && !isScheduledOn(h, date)) return open ? 'Not scheduled today' : 'Not scheduled'
  if (h.target > 1) return `${count} of ${h.target}${h.unit ? ` ${h.unit}` : ''}`
  return isDone(count, 1) ? 'Done' : open ? 'Not done yet' : 'Not done'
}
/** The tick (or − / + counter) that corrects one day of a habit. */
function DayControl({ h, date, name, existing }: { h: Habit; date: string; name: string; existing: HabitLog | undefined }) {
  const actions = useHealthActions(); const count = existing?.count ?? 0
  const set = (c: number) => run(actions.setHabitCount({ habit_id: h.id, date, count: c, existing }))
  if (h.target > 1) return <Flex $gap={2}>
    <IconButton variant="outline" size="sm" aria-label={`Decrease ${h.unit ?? 'count'}, ${name}`} disabled={count <= 0} onClick={() => set(count - 1)}><Minus size={14} /></IconButton>
    <strong style={{ minWidth: 28, textAlign: 'center' }} aria-live="polite">{count}</strong>
    <IconButton variant="outline" size="sm" aria-label={`Increase ${h.unit ?? 'count'}, ${name}`} disabled={count >= 999} onClick={() => set(count + 1)}><Plus size={14} /></IconButton>
  </Flex>
  const done = count >= 1
  return <Tick $done={done} aria-label={`${done ? 'Untick' : 'Tick'} ${name}`} onClick={() => set(done ? 0 : 1)}>{done ? <Check /> : null}</Tick>
}
function HabitDetail({ h, logs, onBack, onEdit }: { h: Habit; logs: HabitLog[]; onBack: () => void; onEdit: () => void }) {
  const actions = useHealthActions(); const [picked, setPicked] = useState<string | null>(null)
  const today = todayKey(); const counts = countsFor(logs, h.id); const streak = currentStreak(h, counts, today)
  const best = longestStreak(h, counts, today); const pickedName = picked === today ? 'Today' : picked ? dateLabel(picked) : ''
  const start = addDays(startOfWeek(today), -42); const cells = Array.from({ length: 49 }, (_, i) => addDays(start, i))
  const doneDays = cells.filter((k) => k <= today && isDone(counts.get(k), h.target)).length; const record = streak > 0 && streak >= best
  const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
  const rows: [string, string][] = [['Routine', ROUTINE_TITLE[h.routine]], ['Repeat', scheduleLabel(h)], ['Target', h.target > 1 ? `${h.target}${h.unit ? ` ${h.unit}` : ''} a day` : 'Once a day'], ['Reminder', h.remind_time ?? 'Off']]
  return <Page>
    <PageTitle title={<Flex $gap={2}><IconButton aria-label="Back to habits" onClick={onBack}><ChevronLeft size={18} /></IconButton>{h.name}</Flex>} action={<Button variant="secondary" onClick={onEdit}>Edit</Button>} />
    <BodyCard><Label>Today</Label><ListCard style={{ border: 0, padding: 0 }}><HabitLine h={h} logs={logs} actions={actions} subtitle={dayStatus(h, counts.get(today) ?? 0, today, true)} /></ListCard></BodyCard>
    <BodyCard>
      <Flex $gap={3}><Thumb style={{ background: 'transparent' }}><Flame /></Thumb><Grow><Label>Current streak</Label><div style={{ fontSize: 22, fontWeight: 600 }}>{days(streak)}</div></Grow><div style={{ textAlign: 'right' }}><Label>Best</Label><strong>{best > 0 ? days(best) : '—'}</strong></div></Flex>
      {best > 0 && !record && <ProgressBar value={streak / (best + 1)} aria-label="Toward your best streak" />}
      <Note>{streak === 0 ? 'Tick it today to start a streak.' : record ? 'Your best streak yet. Keep it going.' : `${days(best - streak + 1)} more to beat your best. One missed day in seven doesn’t break a streak.`}</Note>
    </BodyCard>
    <Section title="Last 7 weeks"><BodyCard>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 28px))', gap: 6 }}>
        {cells.map((k) => { const c = counts.get(k) ?? 0; const st = k > today ? 'future' : c >= h.target ? 'done' : c > 0 ? 'part' : isScheduledOn(h, k) ? 'miss' : 'off'
          return <DayCell key={k} $s={st} $picked={k === picked} disabled={k > today} aria-pressed={k === picked} aria-label={`${dateLabel(k)}, ${DAY_STATE[st]}`} title={`${dateLabel(k)}: ${c}`} onClick={() => setPicked(k === picked ? null : k)} /> })}
      </div>
      <Flex $gap={3} style={{ minHeight: 36, maxWidth: 340 }}>{picked
        ? <><Grow><strong>{pickedName}</strong><Sub>{dayStatus(h, counts.get(picked) ?? 0, picked)}</Sub></Grow><DayControl key={picked} h={h} date={picked} name={pickedName} existing={logs.find((l) => l.habit_id === h.id && l.date === picked)} /></>
        : <><Pill>Done on {days(doneDays)}</Pill><Note>Select a day to correct it.</Note></>}</Flex>
    </BodyCard></Section>
    <Section title="Settings" action={<TextAction onClick={onEdit}>Edit</TextAction>}>
      <ListCard>{rows.map(([l, v]) => <Line key={l}><Main><Dim>{l}</Dim></Main><strong>{v}</strong></Line>)}</ListCard>
    </Section>
  </Page>
}
function HabitForm({ h, onDone }: { h: Habit | null; onDone: () => void }) {
  const actions = useHealthActions()
  const [v, setV] = useState({ name: h?.name ?? '', routine: (h?.routine ?? 'anytime') as Routine, schedule: (h?.schedule ?? 'daily') as HabitSchedule, days: parseDays(h?.days ?? null), target: String(h?.target ?? 1), unit: h?.unit ?? '', remind: h?.remind_time ?? '' })
  return <Form onSubmit={(e) => { e.preventDefault(); return run(actions.saveHabit({ ...(h ?? {}), name: v.name.trim(), routine: v.routine, schedule: v.schedule, days: v.schedule === 'custom' ? v.days.join(',') : null, target: Math.max(1, Math.round(num(v.target) ?? 1)), unit: v.unit.trim() || null, remind_time: v.remind || null }).then(onDone)) }}>
    <Field>Name<Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus /></Field>
    <Field>Routine<Select value={v.routine} onChange={(r) => setV({ ...v, routine: r as Routine })} options={ROUTINES.map((r) => ({ value: r, label: cap(r) }))} /></Field>
    <Field>Repeat<Select value={v.schedule} onChange={(r) => setV({ ...v, schedule: r as HabitSchedule })} options={[{ value: 'daily', label: 'Every day' }, { value: 'weekdays', label: 'Weekdays' }, { value: 'custom', label: 'Pick days' }]} /></Field>
    {v.schedule === 'custom' && <Row>{WEEKDAYS.map((n, i) => <label key={n}><input type="checkbox" checked={v.days.includes(i)} onChange={(e) => setV({ ...v, days: e.target.checked ? [...v.days, i].sort() : v.days.filter((x) => x !== i) })} /> {n}</label>)}</Row>}
    <Row><Field style={{ flex: 1 }}>Times a day<Input value={v.target} onChange={(e) => setV({ ...v, target: e.target.value })} /></Field><Field style={{ flex: 1 }}>Unit<Input value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} placeholder="glasses, pages, min" /></Field></Row>
    <Field>Reminder (phone notification)<Input type="time" value={v.remind} onChange={(e) => setV({ ...v, remind: e.target.value })} /></Field>
    <Row>{h && <Button type="button" variant="ghost" onClick={() => run(actions.deleteHabit(h.id).then(onDone))}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!v.name.trim()}>Save</Button></Row></Form>
}

// ── Body ────────────────────────────────────────────────────────────────────────────────────────
export function BodyPage() {
  const d = useAll(); const actions = useHealthActions(); const [kind, setKind] = useState<BodyKind>('weight'); const [date, setDate] = useState(todayKey()); const [val, setVal] = useState('')
  const rows = d.body.filter((b) => b.kind === kind).sort((a, b) => b.date.localeCompare(a.date)); const u = BODY_LABEL[kind].unit
  const asc = [...rows].reverse(); const change = asc.length > 1 ? r1(asc[asc.length - 1].value - asc[0].value) : null
  const max = Math.max(...asc.map((r) => r.value), 1); const min = Math.min(...asc.map((r) => r.value), max)
  return <Gate d={d}>
    <Page>
      <PageTitle title="Body measurements" subtitle="Weight, body fat, waist" />
      <SegmentedControl value={kind} onChange={(k) => setKind(k as BodyKind)} options={(Object.keys(BODY_LABEL) as BodyKind[]).map((k) => ({ value: k, label: BODY_LABEL[k].label }))} />
      <KpiStrip>
        <KpiTile label={BODY_LABEL[kind].label} value={rows[0] ? `${rows[0].value} ${u}` : '–'} sub={change !== null ? `${change > 0 ? '+' : ''}${change} ${u} since first entry` : 'Log your first entry below'} spark={asc.length > 1 ? asc.map((r) => r.value) : undefined} />
        <KpiTile label="Lowest" value={asc.length > 1 ? `${min} ${u}` : '–'} />
        <KpiTile label="Highest" value={asc.length > 1 ? `${max} ${u}` : '–'} />
        <KpiTile label="Entries" value={String(asc.length)} />
      </KpiStrip>
      <Panel span={7} title="Trend" subtitle={`${BODY_LABEL[kind].label} over time`}>
        {asc.length > 1 ? <LineChart height={230} points={asc.map((r) => ({ x: new Date(r.date + 'T12:00').getTime(), label: dateLabel(r.date), y: r.value }))} format={(v) => `${r1(v)}`} full={(v) => `${r1(v)} ${u}`} />
          : <EmptyState title="Not enough entries" description="Log at least two to see a trend." />}
      </Panel>
      <Panel span={5} title="Log" subtitle="Same time of day, every week or so"><SheetForm style={{ padding: 0 }} onSubmit={(e) => { e.preventDefault(); const n = num(val); if (n == null) return; return run(actions.saveBody({ date, kind, value: n }).then(() => setVal(''))) }}>
        <Flex $gap={3} $wrap><FieldLabel style={{ flex: 1, minWidth: 140 }}>Date<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></FieldLabel><FieldLabel style={{ flex: 1, minWidth: 140 }}>{BODY_LABEL[kind].label} ({u})<Input value={val} onChange={(e) => setVal(e.target.value)} /></FieldLabel><Button type="submit" disabled={num(val) == null}>Log</Button></Flex></SheetForm></Panel>
      <Panel span={12} flush title="History" subtitle={`${rows.length} entries`}>
        <DataTable ariaLabel="Body history" rows={rows} id={(r) => r.id} minWidth={320}
          empty={<div style={{ padding: 16 }}><EmptyState title="No entries yet" description="Log your first one above." /></div>}
          cols={[
            { key: 'date', header: 'Date', sort: (a, b) => a.date.localeCompare(b.date), render: (r) => dateLabel(r.date) },
            { key: 'v', header: BODY_LABEL[kind].label, align: 'right', sort: (a, b) => a.value - b.value, render: (r) => <strong>{r.value} {u}</strong> },
            { key: 'chg', header: 'Change', align: 'right', render: (r) => { const i = rows.findIndex((x) => x.id === r.id); const p = rows[i + 1]; return p ? `${r.value - p.value > 0 ? '+' : ''}${r1(r.value - p.value)} ${u}` : '—' } },
            { key: 'del', header: '', width: '56px', render: (r) => <IconButton aria-label="Delete entry" onClick={() => run(actions.deleteBody(r.id))}><Trash2 size={15} /></IconButton> },
          ] as Col<(typeof rows)[number]>[]} />
      </Panel>
    </Page></Gate>
}
