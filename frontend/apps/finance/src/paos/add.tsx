/**
 * Global Add (2026-12-21): one place to add a task, expense, habit, meal or weight from anywhere.
 * `AddProvider` wraps the app shell; `useAdd().open(kind?)` opens a real dialog (no kind = the chooser);
 * ⌘N / Ctrl+N opens the chooser, or the page's own default kind when a page registers one with `useAddDefault`.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import styled from 'styled-components'
import { Flame, Receipt, Scale, SquareCheck, Utensils } from '@ct/shared/icons'
import { Button, Input, Select, Sheet } from '@ledgr/ui'
import { Field, Form, Row, Spacer } from './ui'
import { Kbd, useHotkeys } from './desk'
import { newId, savedLine, toPaise, useAccountsRaw, useAllTransactions, useBudgets, useCategories, useSaveTransaction } from './data'
import { AREAS, AREA_LABEL, todayKey, usePlannerActions, useWorkspaceConfig, type Area } from './planner'
import { ROUTINES, SLOTS, useFoods, useHealthActions, type MealSlot, type Routine } from './health'
import { errorText } from '@ct/shared/lib/utils'

export type AddKind = 'task' | 'expense' | 'habit' | 'meal' | 'weight'
const ITEMS: { kind: AddKind; label: string; key: string; icon: ReactNode; hint: string }[] = [
  { kind: 'task', label: 'Task', key: 't', icon: <SquareCheck />, hint: 'Workspace' },
  { kind: 'expense', label: 'Expense', key: 'e', icon: <Receipt />, hint: 'Finance' },
  { kind: 'habit', label: 'Habit', key: 'h', icon: <Flame />, hint: 'Health' },
  { kind: 'meal', label: 'Meal', key: 'm', icon: <Utensils />, hint: 'Health' },
  { kind: 'weight', label: 'Weight', key: 'w', icon: <Scale />, hint: 'Health' },
]
type Def = AddKind | (() => void) | null
interface Ctx { open: (k?: AddKind) => void; setDefault: (k: Def) => void }
const AddCtx = createContext<Ctx>({ open: () => {}, setDefault: () => {} })
export const useAdd = () => useContext(AddCtx)
/** While the calling page is mounted, ⌘N opens this kind straight away instead of the chooser. */
export function useAddDefault(kind: Def) {
  const { setDefault } = useAdd()
  useEffect(() => { setDefault(kind); return () => setDefault(null) }, [kind, setDefault])
}

const Choices = styled.div`display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;padding:16px;`
const Choice = styled.button`
  all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:${({ theme }) => theme.radii.lg};
  border:1px solid ${({ theme }) => theme.color.border};background:${({ theme }) => theme.color.card};
  &:hover{border-color:${({ theme }) => theme.color.input};background:${({ theme }) => theme.color.muted};}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
  svg{width:22px;height:22px;color:${({ theme }) => theme.color.primaryText};} b{font-weight:600;} small{color:${({ theme }) => theme.color.mutedForeground};}
`

export function AddProvider({ children }: { children: ReactNode }) {
  const [kind, setKind] = useState<AddKind | 'choose' | null>(null)
  const def = useRef<Def>(null)
  const ctx = useMemo<Ctx>(() => ({ open: (k) => setKind(k ?? 'choose'), setDefault: (k) => { def.current = k } }), [])
  useHotkeys({ 'mod+n': () => { const d = def.current; if (typeof d === 'function') d(); else setKind(d ?? 'choose') } })
  useHotkeys(kind === 'choose' ? Object.fromEntries(ITEMS.map((i) => [i.key, () => setKind(i.kind)])) : {}, kind === 'choose')
  const close = () => setKind(null)
  const title = kind === 'choose' ? 'Add' : ITEMS.find((i) => i.kind === kind)?.label ? `New ${ITEMS.find((i) => i.kind === kind)!.label.toLowerCase()}` : ''
  return (
    <AddCtx.Provider value={ctx}>
      {children}
      <Sheet open={kind !== null} onOpenChange={(o) => !o && close()} title={title}>
        {kind === 'choose' && <Choices>{ITEMS.map((i) => <Choice key={i.kind} type="button" onClick={() => setKind(i.kind)}>{i.icon}<b>{i.label}</b><small>{i.hint}<Kbd>{i.key}</Kbd></small></Choice>)}</Choices>}
        {kind === 'task' && <TaskAdd onDone={close} />}
        {kind === 'expense' && <ExpenseAdd onDone={close} />}
        {kind === 'habit' && <HabitAdd onDone={close} />}
        {kind === 'meal' && <MealAdd onDone={close} />}
        {kind === 'weight' && <WeightAdd onDone={close} />}
      </Sheet>
    </AddCtx.Provider>
  )
}

const Actions = ({ onDone, label, disabled, busy }: { onDone: () => void; label?: string; disabled?: boolean; busy?: boolean }) =>
  <Row><Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={disabled} loading={busy}>{label ?? 'Add'}</Button></Row>

function TaskAdd({ onDone }: { onDone: () => void }) {
  const { saveTask } = usePlannerActions(); const [title, setTitle] = useState(''); const [due, setDue] = useState(todayKey()); const { config } = useWorkspaceConfig(); const [picked, setArea] = useState<string | null>(null); const area = picked ?? config.defaultArea ?? ''; const [busy, setBusy] = useState(false)
  return <Form onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await saveTask({ title: title.trim(), due_date: due || null, area: (area || null) as Area | null }); toast.success('Task added'); onDone() } catch (x) { toast.error(errorText(x)) } setBusy(false) }}>
    <Field>Task<Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="What needs doing?" /></Field>
    <Row><Field style={{ flex: 1 }}>Due<Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
      <Field style={{ flex: 1 }}>Area<Select value={area} onChange={(v) => setArea(String(v))} options={[{ value: '', label: 'General' }, ...AREAS.map((a) => ({ value: a, label: AREA_LABEL[a] }))]} /></Field></Row>
    <Actions onDone={onDone} disabled={!title.trim()} busy={busy} />
  </Form>
}

function ExpenseAdd({ onDone }: { onDone: () => void }) {
  const accts = (useAccountsRaw().data ?? []).filter((a) => !a.archived && a.type !== 'person_loan'); const allCats = useCategories().data ?? []; const cats = allCats.filter((c) => c.kind === 'expense' && !c.hidden)
  const budgets = useBudgets().data ?? []; const txs = useAllTransactions().data ?? []; const save = useSaveTransaction(); const [amount, setAmount] = useState(''); const [acct, setAcct] = useState(''); const [cat, setCat] = useState(''); const [note, setNote] = useState(''); const [date, setDate] = useState(todayKey())
  const account = acct || accts[0]?.id || ''
  if (accts.length === 0) return <Form as="div"><p style={{ margin: 0 }}>Add an account first (Finance › Accounts), then log expenses here.</p><Actions onDone={onDone} label="OK" disabled /></Form>
  return <Form onSubmit={async (e) => { e.preventDefault(); const p = toPaise(Number(amount)); if (!(p > 0)) return toast.error('Enter an amount')
    const occurred = new Date(`${date}T12:00:00`).getTime(); const line = savedLine({ type: 'expense', amount_paise: p, category_id: cat || null, occurred_at: occurred }, budgets, allCats, txs)
      try { await save.mutateAsync({ id: newId(), type: 'expense', amount_paise: p, currency: 'INR', account_id: account, to_account_id: null, category_id: cat || null, note: note.trim() || null, description: null, occurred_at: new Date(`${date}T12:00:00`).getTime(), status: 'confirmed', source: 'manual', import_ref: null } as never); toast.success(line); onDone() } catch (x) { toast.error(errorText(x)) } }}>
    <Field>Amount (₹)<Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
    <Field>Account<Select value={account} onChange={(v) => setAcct(String(v))} options={accts.map((a) => ({ value: a.id, label: a.name }))} /></Field>
    <Field>Category<Select value={cat} onChange={(v) => setCat(String(v))} options={[{ value: '', label: 'None' }, ...cats.map((c) => ({ value: c.id, label: c.name }))]} /></Field>
    <Field>Note<Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    <Field>Date<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
    <Actions onDone={onDone} disabled={!(Number(amount) > 0)} busy={save.isPending} />
  </Form>
}

function HabitAdd({ onDone }: { onDone: () => void }) {
  const a = useHealthActions(); const [name, setName] = useState(''); const [routine, setRoutine] = useState<Routine>('anytime'); const [busy, setBusy] = useState(false)
  return <Form onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await a.saveHabit({ name: name.trim(), routine, id: newId() } as never); toast.success('Habit added'); onDone() } catch (x) { toast.error(errorText(x)) } setBusy(false) }}>
    <Field>Habit<Input value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="Drink water, read, stretch…" /></Field>
    <Field>Routine<Select value={routine} onChange={(v) => setRoutine(v as Routine)} options={ROUTINES.map((r) => ({ value: r, label: r[0].toUpperCase() + r.slice(1) }))} /></Field>
    <Actions onDone={onDone} disabled={!name.trim()} busy={busy} />
  </Form>
}

function MealAdd({ onDone }: { onDone: () => void }) {
  const foods = useFoods().data ?? []; const a = useHealthActions(); const h = new Date().getHours()
  const [food, setFood] = useState(''); const [qty, setQty] = useState('1'); const [slot, setSlot] = useState<MealSlot>(h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner'); const [busy, setBusy] = useState(false)
  const f = foods.find((x) => x.id === food); const n = Number(qty) > 0 ? Number(qty) : 1
  return <Form onSubmit={async (e) => { e.preventDefault(); if (!f) return; setBusy(true)
    try { await a.saveMeal({ date: todayKey(), slot, food_id: f.id, name: f.name, quantity: n, kcal: f.kcal * n, protein_g: f.protein_g * n, carbs_g: f.carbs_g * n, fat_g: f.fat_g * n, planned: false, eaten_at: Date.now() }); toast.success('Meal logged'); onDone() } catch (x) { toast.error(errorText(x)) } setBusy(false) }}>
    <Field>Food<Select value={food} onChange={(v) => setFood(String(v))} options={[{ value: '', label: foods.length ? 'Choose a food…' : 'No saved foods yet (add one under Health › Foods)' }, ...[...foods].sort((x, y) => x.name.localeCompare(y.name)).map((x) => ({ value: x.id, label: `${x.name}${x.serving_label ? ` (${x.serving_label})` : ''}` }))]} /></Field>
    <Row><Field style={{ flex: 1 }}>Servings<Input value={qty} onChange={(e) => setQty(e.target.value)} /></Field><Field style={{ flex: 1 }}>Meal<Select value={slot} onChange={(v) => setSlot(v as MealSlot)} options={SLOTS} /></Field></Row>
    <Actions onDone={onDone} disabled={!f} busy={busy} label="Log meal" />
  </Form>
}

function WeightAdd({ onDone }: { onDone: () => void }) {
  const a = useHealthActions(); const [val, setVal] = useState(''); const [date, setDate] = useState(todayKey()); const [busy, setBusy] = useState(false)
  const n = parseFloat(val)
  return <Form onSubmit={async (e) => { e.preventDefault(); if (!Number.isFinite(n)) return; setBusy(true); try { await a.saveBody({ date, kind: 'weight', value: n }); toast.success('Weight logged'); onDone() } catch (x) { toast.error(errorText(x)) } setBusy(false) }}>
    <Row><Field style={{ flex: 1 }}>Weight (kg)<Input value={val} onChange={(e) => setVal(e.target.value)} autoFocus inputMode="decimal" /></Field><Field style={{ flex: 1 }}>Date<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field></Row>
    <Actions onDone={onDone} disabled={!Number.isFinite(n)} busy={busy} label="Log" />
  </Form>
}
