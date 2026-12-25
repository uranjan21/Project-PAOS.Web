import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import styled, { useTheme } from 'styled-components'
import { Button, EmptyState, Input, Select, SegmentedControl } from '@ledgr/ui'
import { ArrowLeftRight, Banknote, CreditCard, HandCoins, Landmark, PiggyBank, Receipt, TrendingUp, Wallet } from '@ct/shared/icons'
import { Folder, Plus, Trash2 } from 'lucide-react'
import {
  Amount, Bar, CardGrid, Eyebrow, Field, Form, GridFull, KpiStrip, KpiTile, ListRow, Muted, MonthNav, PageGrid, PageHead, Panel, Pill, Row, RowCard, RowMain,
  Ring, Spacer, SplitPane, Stack, Thumb, Title,
} from './ui'
import {
  BarChart, BulkActions, CategoryIcon, DataTable, DetailPanel, Donut, FilterSelect, Kbd, Legend, PanelState, SearchField, Toolbar, useHotkeys,
  type Col,
} from './desk'
import { useAddDefault } from './add'
import { errorText } from '@ct/shared/lib/utils'
import {
  formatMoney, loadError, monthKey, monthLabel, shiftMonth, monthRange, newId, toPaise, useAccountsRaw, useAllTransactions, useBudgets,
  useCategories, useDeleteAccount, useDeleteBudget, useDeleteGoal, useDeleteTransaction, useGoalContributions,
  useGoals, useRecurring, useSaveAccount, useSaveBudget, useSeedCategories, useSaveContribution, useSaveGoal, useSaveTransaction, withBalances, useTags, useTemplates, useTxTags, useSetTxTags, savedLine,
  type Account, type AccountType, type Category, type Kind, type Transaction, type TxType,
} from './data'

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'bank', label: 'Bank' }, { value: 'credit_card', label: 'Credit card' }, { value: 'cash', label: 'Cash' },
  { value: 'wallet', label: 'Wallet' }, { value: 'person_loan', label: 'Person (lent / borrowed)' },
  { value: 'investment', label: 'Investment' }, { value: 'deposit', label: 'Deposit (FD / RD)' }, { value: 'loan', label: 'Loan' }, { value: 'other', label: 'Other' },
]
const ACCOUNT_GROUPS: { title: string; types: AccountType[] }[] = [
  { title: 'What you have', types: ['bank', 'cash', 'wallet', 'investment', 'deposit', 'other'] },
  { title: 'What you owe', types: ['credit_card', 'loan'] },
  { title: 'People', types: ['person_loan'] },
]
const dayLabel = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const shortDay = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const toInputDate = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const act = async (p: Promise<unknown>) => { try { await p } catch (e) { toast.error(errorText(e)) } }
const sum = (txs: Transaction[], type: TxType) => txs.filter((t) => t.type === type).reduce((s, t) => s + t.amount_paise, 0)

function useFinance() {
  const accounts = useAccountsRaw(); const cats = useCategories(); const txs = useAllTransactions()
  const budgets = useBudgets(); const goals = useGoals(); const contribs = useGoalContributions()
  const qs = [accounts, cats, txs, budgets, goals, contribs]
  return { accounts: accounts.data ?? [], cats: cats.data ?? [], txs: txs.data ?? [], budgets: budgets.data ?? [], goals: goals.data ?? [], contribs: contribs.data ?? [], loading: qs.some((q) => q.isLoading), error: loadError(qs) }
}
type F = ReturnType<typeof useFinance>

/** Spend (or income) by category for the given transactions; transactions without a category become an "Uncategorised" slice so the total always equals the sum of the month. */
export function breakdown(txs: Transaction[], cats: Category[], kind: Kind) {
  const m = new Map<string, number>()
  for (const t of txs) if (t.type === kind) { const k = t.category_id && cats.some((c) => c.id === t.category_id) ? t.category_id : '__none'; m.set(k, (m.get(k) ?? 0) + t.amount_paise) }
  return [...m.entries()].map(([key, value]) => ({ key, value, cat: cats.find((c) => c.id === key) ?? null, label: key === '__none' ? 'Uncategorised' : cats.find((c) => c.id === key)?.name ?? 'Category' })).sort((a, b) => b.value - a.value)
}
const useSlicePalette = () => { const t = useTheme(); return [t.color.primaryDeep, t.color.accent, '#2f6f9f', '#b4533f', '#6d4f9f', '#2f7a4d', '#b9731c', '#5b7a5e'] }
const trend6 = (txs: Transaction[], month: string, type: TxType) => Array.from({ length: 6 }, (_, i) => { const k = shiftMonth(month, i - 5); const r = monthRange(k)
  return { key: k, label: monthLabel(k).slice(0, 3), value: txs.filter((t) => t.type === type && t.occurred_at >= r.start && t.occurred_at < r.end).reduce((a, t) => a + t.amount_paise, 0) } })

function Gate({ f, children }: { f: F; children: React.ReactNode }) {
  return <PanelState loading={f.loading} error={f.error} rows={8}>{children}</PanelState>
}
const txTitle = (t: Transaction) => t.note || t.description || ''

// ── Overview ────────────────────────────────────────────────────────────────────────────────────
export function OverviewPage() {
  const f = useFinance(); const [month, setMonth] = useState(monthKey(new Date())); const nav = useNavigate(); const palette = useSlicePalette()
  const { start, end } = monthRange(month)
  const inMonth = useMemo(() => f.txs.filter((t) => t.occurred_at >= start && t.occurred_at < end), [f.txs, start, end])
  const expense = sum(inMonth, 'expense'); const income = sum(inMonth, 'income')
  const overall = f.budgets.find((b) => b.kind === 'expense' && b.category_id == null && (b.month === month || b.month == null))
  const accts = withBalances(f.accounts, f.txs).filter((a) => !a.archived); const net = accts.reduce((s, a) => s + a.balance_paise, 0)
  const left = overall ? overall.amount_paise - expense : null
  const slices = breakdown(inMonth, f.cats, 'expense')
  const trend = trend6(f.txs, month, 'expense'); const avg = Math.round(trend.reduce((a, t) => a + t.value, 0) / 6)
  const prev = trend[4].value
  const recent = inMonth.slice(0, 8)
  return (
    <Gate f={f}>
      <PageGrid>
        <GridFull><PageHead title="Finance" subtitle="Where your money went this month" actions={<MonthNav value={month} onChange={setMonth} />} /></GridFull>
        <GridFull><KpiStrip>
          <KpiTile label="Spent this month" value={formatMoney(expense)} delta={prev > 0 ? `${expense >= prev ? '+' : '−'}${Math.round((Math.abs(expense - prev) / prev) * 100)}% vs last month` : undefined} deltaTone={expense > prev ? 'warn' : 'good'} sub={overall ? `of ${formatMoney(overall.amount_paise)} budget` : undefined} progress={overall ? expense / overall.amount_paise : undefined} over={overall ? expense > overall.amount_paise : false} spark={trend.map((t) => t.value)} onClick={() => nav('/app/finance/stats')} />
          <KpiTile label="Income" value={formatMoney(income)} sub={`${inMonth.filter((t) => t.type === 'income').length} credits`} />
          <KpiTile label="Net" value={formatMoney(income - expense, { signed: true })} tone={income - expense < 0 ? 'neg' : 'pos'} sub="Income − spent" />
          <KpiTile label="Net worth" value={formatMoney(net)} sub={`${accts.length} account${accts.length === 1 ? '' : 's'}`} onClick={() => nav('/app/finance/accounts')} />
          <KpiTile label="Budget left" value={left == null ? '—' : formatMoney(Math.max(left, 0))} tone={left != null && left < 0 ? 'neg' : undefined} sub={left == null ? 'Set one in Budgets' : left < 0 ? `Over by ${formatMoney(-left)}` : 'this month'} onClick={() => nav('/app/finance/plan')} />
        </KpiStrip></GridFull>
        <Panel span={8} title="Spending, last 6 months" subtitle={`Average ${formatMoney(avg)} a month`}>
          <BarChart data={trend} highlight={month} full={formatMoney} />
        </Panel>
        <Panel span={4} title="By category" subtitle={monthLabel(month)}>
          {slices.length === 0 ? <Muted>No spending this month.</Muted> : <Stack style={{ alignItems: 'center', gap: 12 }}>
            <Donut slices={slices.slice(0, 7).map((s, i) => ({ key: s.key, label: s.label, value: s.value, color: s.key === '__none' ? '#8a8f98' : palette[i % palette.length] }))} total={expense} size={170}
              centre={<><Eyebrow>Spent</Eyebrow><b style={{ fontSize: 18, fontVariantNumeric: 'tabular-nums' }}>{formatMoney(expense)}</b></>} />
            <Legend>{slices.slice(0, 4).map((s, i) => <span key={s.key}><i style={{ background: s.key === '__none' ? '#8a8f98' : palette[i % palette.length] }} />{s.label}</span>)}</Legend>
          </Stack>}
        </Panel>
        <BudgetVsActual f={f} month={month} inMonth={inMonth} />
        <Panel span={8} title="Recent transactions" actions={<Button size="sm" variant="ghost" onClick={() => nav('/app/finance/transactions')}>See all ›</Button>}>
          {recent.length === 0 ? <EmptyState title="No transactions this month" description="Add one with ⌘N, or sync from your phone." /> : recent.map((t) => {
            const c = f.cats.find((x) => x.id === t.category_id); const a = f.accounts.find((x) => x.id === t.account_id)
            return <ListRow key={t.id}><CategoryIcon cat={c} fallback={t.type === 'transfer' ? <ArrowLeftRight /> : undefined} />
              <RowMain><Title>{txTitle(t) || c?.name || (t.type === 'transfer' ? 'Transfer' : 'Transaction')}</Title><Muted>{[txTitle(t) ? c?.name : null, a?.name, shortDay(t.occurred_at)].filter(Boolean).join(' · ')}</Muted></RowMain>
              <Amount $tone={t.type === 'income' ? 'pos' : t.type === 'expense' ? 'neg' : undefined}>{t.type === 'income' ? '+' : t.type === 'expense' ? '−' : ''}{formatMoney(t.amount_paise)}</Amount></ListRow>
          })}
        </Panel>
        <UpcomingBills />
        <GoalsProgress f={f} />
      </PageGrid>
    </Gate>
  )
}

function BudgetVsActual({ f, month, inMonth }: { f: F; month: string; inMonth: Transaction[] }) {
  const spend = new Map(breakdown(inMonth, f.cats, 'expense').map((s) => [s.key, s.value]))
  const rows = f.budgets.filter((b) => b.kind === 'expense' && b.category_id && (b.month === month || b.month == null)).filter((b) => b.month === month || !f.budgets.some((x) => x.category_id === b.category_id && x.month === month))
  return (
    <Panel span={4} title="Budget vs actual" subtitle="Category limits">
      {rows.length === 0 && <Muted>No category budgets yet. Set them in Plan.</Muted>}
      {rows.slice(0, 6).map((b) => { const c = f.cats.find((x) => x.id === b.category_id); const s = spend.get(b.category_id!) ?? 0
        return <div key={b.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><Row><CategoryIcon cat={c} size={24} /><Title>{c?.name ?? 'Category'}</Title><Spacer /><Amount $tone={s > b.amount_paise ? 'neg' : undefined}>{formatMoney(s)}</Amount><Muted>/ {formatMoney(b.amount_paise)}</Muted></Row>
          <Bar $pct={(s / b.amount_paise) * 100} $over={s > b.amount_paise} /></div> })}
    </Panel>
  )
}
function GoalsProgress({ f }: { f: F }) {
  const goals = f.goals.filter((g) => !g.archived && !g.completed_at)
  return (
    <Panel span={6} title="Goals">
      {goals.length === 0 && <Muted>No goals yet. Add one in Plan.</Muted>}
      {goals.slice(0, 5).map((g) => { const saved = f.contribs.filter((c) => c.goal_id === g.id).reduce((s, c) => s + c.amount_paise, 0)
        return <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><Row><Title>{g.name}</Title><Spacer /><Amount>{formatMoney(saved)}</Amount><Muted>/ {formatMoney(g.target_paise)}</Muted></Row><Bar $pct={(saved / g.target_paise) * 100} /></div> })}
    </Panel>
  )
}
function UpcomingBills() {
  const q = useRecurring(); const rules = (q.data ?? []).filter((r) => r.active && r.next_at && r.type === 'expense').sort((a, b) => a.next_at! - b.next_at!).slice(0, 5)
  return (
    <Panel span={6} title="Upcoming bills">
      <PanelState loading={q.isLoading} error={loadError([q])} empty={rules.length === 0} emptyTitle="No bills or EMIs due" emptyHint="Add them under More.">
        {rules.map((r) => <Row key={r.id}><Thumb><Receipt /></Thumb><RowMain><Title>{r.name}</Title><Muted>{dayLabel(r.next_at!)}</Muted></RowMain><Amount>{formatMoney(r.amount_paise)}</Amount></Row>)}
      </PanelState>
    </Panel>
  )
}

// ── Transactions ────────────────────────────────────────────────────────────────────────────────
type Sort = { key: string; dir: 'asc' | 'desc' } | null
export function TransactionsPage() {
  const f = useFinance(); const tagsQ = useTags(); const linksQ = useTxTags(); const [month, setMonth] = useState(monthKey(new Date()))
  const [open, setOpen] = useState<Partial<Transaction> | null>(null); const del = useDeleteTransaction(); const save = useSaveTransaction()
  const [q, setQ] = useState(''); const [type, setType] = useState(''); const [catF, setCatF] = useState(''); const [acctF, setAcctF] = useState(''); const [tagF, setTagF] = useState(''); const [dayPick, setDayPick] = useState<string | null>(null)
  const [sel, setSel] = useState<Set<string>>(new Set()); const [sort, setSort] = useState<Sort>({ key: 'date', dir: 'desc' }); const [bulkCat, setBulkCat] = useState('')
  const search = useRef<HTMLInputElement>(null)
  useAddDefault(() => setOpen({ type: 'expense', occurred_at: Date.now() }))
  useHotkeys({ '/': () => search.current?.focus(), Escape: () => { setOpen(null); setSel(new Set()) } })
  const { start, end } = monthRange(month); const needle = q.trim().toLowerCase()
  const cat = (id: string | null) => f.cats.find((c) => c.id === id); const acct = (id: string | null) => f.accounts.find((a) => a.id === id)?.name ?? '—'
  const tagTx = useMemo(() => new Set((linksQ.data ?? []).filter((l) => l.tag_id === tagF && l.deleted_at == null).map((l) => l.transaction_id)), [linksQ.data, tagF])
  const monthRows = f.txs.filter((t) => t.occurred_at >= start && t.occurred_at < end)
  const rows = monthRows.filter((t) => (!needle || [t.note, t.description, cat(t.category_id)?.name, acct(t.account_id)].some((x) => x?.toLowerCase().includes(needle)))
    && (!type || t.type === type) && (!catF || (catF === '__none' ? !t.category_id : t.category_id === catF)) && (!acctF || t.account_id === acctF || t.to_account_id === acctF) && (!tagF || tagTx.has(t.id))
    && (!dayPick || toInputDate(t.occurred_at) === dayPick))
  const filtered = !!(needle || type || catF || acctF || tagF || dayPick)
  const tIn = sum(rows, 'income'); const tOut = sum(rows, 'expense')
  const cols: Col<Transaction>[] = [
    { key: 'date', header: 'Date', width: '96px', sort: (a, b) => a.occurred_at - b.occurred_at, render: (t) => <span>{shortDay(t.occurred_at)}</span> },
    { key: 'desc', header: 'Description', grow: true, sort: (a, b) => txTitle(a).localeCompare(txTitle(b)), render: (t) => txTitle(t) || <Muted>{t.type === 'transfer' ? 'Transfer' : '—'}</Muted> },
    { key: 'cat', header: 'Category', hideBelow: 700, sort: (a, b) => (cat(a.category_id)?.name ?? '').localeCompare(cat(b.category_id)?.name ?? ''),
      render: (t) => t.type === 'transfer' ? <Row style={{ gap: 8 }}><CategoryIcon size={24} fallback={<ArrowLeftRight />} />Transfer</Row> : <Row style={{ gap: 8 }}><CategoryIcon cat={cat(t.category_id)} size={24} />{cat(t.category_id)?.name ?? <Muted>Uncategorised</Muted>}</Row> },
    { key: 'acct', header: 'Account', hideBelow: 820, sort: (a, b) => acct(a.account_id).localeCompare(acct(b.account_id)), render: (t) => t.type === 'transfer' ? `${acct(t.account_id)} → ${acct(t.to_account_id)}` : acct(t.account_id) },
    { key: 'amt', header: 'Amount', align: 'right', width: '130px', sort: (a, b) => a.amount_paise - b.amount_paise, render: (t) => <Amount $tone={t.type === 'income' ? 'pos' : t.type === 'expense' ? 'neg' : undefined}>{t.type === 'income' ? '+' : t.type === 'expense' ? '−' : ''}{formatMoney(t.amount_paise)}</Amount> },
  ]
  const bulkDelete = () => { if (!window.confirm(`Delete ${sel.size} transaction${sel.size === 1 ? '' : 's'}? This syncs to your phone.`)) return; void act(Promise.all([...sel].map((id) => del.mutateAsync(id))).then(() => { toast.success('Deleted'); setSel(new Set()); if (open?.id && sel.has(open.id)) setOpen(null) })) }
  const bulkCategorise = () => { if (!bulkCat) return; void act(Promise.all(f.txs.filter((t) => sel.has(t.id) && t.type !== 'transfer').map((t) => save.mutateAsync({ ...t, category_id: bulkCat === '__none' ? null : bulkCat }))).then(() => { toast.success('Category updated'); setSel(new Set()); setBulkCat('') })) }
  const catOpts = f.cats.filter((c) => !c.hidden)
  return (
    <Gate f={f}>
      <PageGrid>
        <GridFull><PageHead title="Transactions" subtitle={`${rows.length} in ${monthLabel(month)}${filtered ? ' (filtered)' : ''}`}
          actions={<><MonthNav value={month} onChange={setMonth} /><Button disabled={f.accounts.length === 0} onClick={() => setOpen({ type: 'expense', occurred_at: Date.now() })}><Plus size={14} /> Add <Kbd>⌘N</Kbd></Button></>} /></GridFull>
        <GridFull><KpiStrip $min={170}>
          <KpiTile label="Income" value={formatMoney(tIn)} tone="pos" sub={`${rows.filter((t) => t.type === 'income').length} transactions`} />
          <KpiTile label="Expense" value={formatMoney(tOut)} tone="neg" sub={`${rows.filter((t) => t.type === 'expense').length} transactions`} />
          <KpiTile label="Total" value={formatMoney(tIn - tOut, { signed: true })} tone={tIn - tOut < 0 ? 'neg' : undefined} sub="Income − expense" />
        </KpiStrip></GridFull>
        <GridFull><Toolbar>
          <SearchField ref={search} placeholder="Search note, category or account  ( / )" aria-label="Search transactions" value={q} onChange={(e) => setQ(e.target.value)} />
          <FilterSelect aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option><option value="expense">Expense</option><option value="income">Income</option><option value="transfer">Transfer</option></FilterSelect>
          <FilterSelect aria-label="Category" value={catF} onChange={(e) => setCatF(e.target.value)}><option value="">All categories</option><option value="__none">Uncategorised</option>{catOpts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</FilterSelect>
          <FilterSelect aria-label="Account" value={acctF} onChange={(e) => setAcctF(e.target.value)}><option value="">All accounts</option>{f.accounts.filter((a) => !a.archived).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</FilterSelect>
          {(tagsQ.data ?? []).some((t) => !t.archived) && <FilterSelect aria-label="Tag" value={tagF} onChange={(e) => setTagF(e.target.value)}><option value="">All tags</option>{(tagsQ.data ?? []).filter((t) => !t.archived).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</FilterSelect>}
          <input type="date" aria-label="Pick a day" value={dayPick ?? ''} min={toInputDate(start)} max={toInputDate(end - 1)} onChange={(e) => setDayPick(e.target.value || null)} style={{ height: 36, borderRadius: 8, padding: '0 8px', font: 'inherit', background: 'transparent', color: 'inherit', border: '1px solid currentColor', borderColor: 'var(--input)' }} />
          {filtered && <Button size="sm" variant="ghost" onClick={() => { setQ(''); setType(''); setCatF(''); setAcctF(''); setTagF(''); setDayPick(null) }}>Clear filters</Button>}
        </Toolbar></GridFull>
        {f.accounts.length === 0 && <GridFull><EmptyState title="Add an account first" description="Create an account in Accounts, or turn on Finance sync on your phone." /></GridFull>}
        {f.accounts.length > 0 && <GridFull><SplitPane $right={420} $open={!!open}>
          <Panel span={0} flush title="Ledger" subtitle="↑ ↓ or j k to move · x to select · Enter to open">
            <div style={{ padding: '0 16px' }}><BulkActions count={sel.size} onClear={() => setSel(new Set())}>
              <FilterSelect aria-label="Recategorise to" value={bulkCat} onChange={(e) => setBulkCat(e.target.value)}><option value="">Recategorise…</option><option value="__none">Uncategorised</option>{catOpts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</FilterSelect>
              <Button size="sm" variant="outline" disabled={!bulkCat} onClick={bulkCategorise}>Apply</Button>
              <Button size="sm" variant="destructive" onClick={bulkDelete}><Trash2 size={14} /> Delete</Button>
            </BulkActions></div>
            <DataTable ariaLabel="Transactions" rows={rows} cols={cols} id={(t) => t.id} activeId={open?.id ?? null} onOpen={(t) => setOpen(t)} selected={sel} onSelect={setSel}
              sort={sort} onSort={setSort} minWidth={620} empty={<div style={{ padding: 16 }}><EmptyState title={filtered ? 'No transactions match' : 'No transactions this month'} description={filtered ? 'Try clearing a filter.' : 'Press ⌘N to add one.'} /></div>}
              groupBy={sort?.key === 'date' ? { key: (t) => toInputDate(t.occurred_at), head: (_k, list) => <Row><Eyebrow>{dayLabel(list[0].occurred_at)}</Eyebrow><Spacer />{sum(list, 'income') > 0 && <Muted>+{formatMoney(sum(list, 'income'))}</Muted>}{sum(list, 'expense') > 0 && <Muted>−{formatMoney(sum(list, 'expense'))}</Muted>}</Row> } : undefined} />
          </Panel>
          {open ? <DetailPanel title={open.id ? 'Edit transaction' : 'New transaction'} onClose={() => setOpen(null)}>
            <TxForm key={open.id ?? 'new'} initial={open} f={f} onClose={() => setOpen(null)} onDelete={open.id ? async () => { try { await del.mutateAsync(open.id!); setOpen(null) } catch (e) { toast.error(errorText(e)) } } : undefined} />
          </DetailPanel> : null}
        </SplitPane></GridFull>}
      </PageGrid>
    </Gate>
  )
}

function TxForm({ initial, f, onClose, onDelete }: { initial: Partial<Transaction>; f: F; onClose: () => void; onDelete?: () => void }) {
  const save = useSaveTransaction(); const setLinks = useSetTxTags(); const allTags = useTags().data ?? []; const links = useTxTags().data ?? []; const favs = useTemplates().data ?? []
  const existingLinks = links.filter((l) => l.transaction_id === initial.id)
  const [tagIds, setTagIds] = useState<string[]>(existingLinks.filter((l) => l.deleted_at == null).map((l) => l.tag_id))
  const [type, setType] = useState<TxType>(initial.type ?? 'expense')
  const [amount, setAmount] = useState(initial.amount_paise ? String(initial.amount_paise / 100) : '')
  const [accountId, setAccountId] = useState(initial.account_id ?? f.accounts.find((a) => !a.archived)?.id ?? '')
  const [toId, setToId] = useState(initial.to_account_id ?? '')
  const [categoryId, setCategoryId] = useState(initial.category_id ?? '')
  const [note, setNote] = useState(initial.note ?? '')
  const [date, setDate] = useState(toInputDate(initial.occurred_at ?? Date.now()))
  const cats = f.cats.filter((c) => !c.hidden && c.kind === (type === 'income' ? 'income' : 'expense'))
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const paise = toPaise(Number(amount))
    if (!(paise > 0)) return toast.error('Enter an amount')
    if (type === 'transfer' && (!toId || toId === accountId)) return toast.error('Pick a different destination account')
    try {
      const id = initial.id ?? newId()
      const line = initial.id ? null : savedLine({ type, amount_paise: paise, category_id: categoryId || null, occurred_at: new Date(`${date}T12:00:00`).getTime() }, f.budgets, f.cats, f.txs)
      await save.mutateAsync({ ...initial, id, type, amount_paise: paise, currency: 'INR', account_id: accountId,
        to_account_id: type === 'transfer' ? toId : null, category_id: type === 'transfer' ? null : categoryId || null,
        note: note.trim() || null, occurred_at: new Date(`${date}T12:00:00`).getTime(),
        status: initial.status ?? 'confirmed', source: initial.source ?? 'manual' })
      if (tagIds.length > 0 || existingLinks.length > 0) await setLinks.mutateAsync({ transactionId: id, tagIds, existing: existingLinks })
      if (line) toast.success(line)
      onClose()
    } catch (err) { toast.error(errorText(err)) }
  }
  const acctOpts = f.accounts.filter((a) => !a.archived || a.id === accountId).map((a) => ({ value: a.id, label: a.name }))
  return (
    <Form onSubmit={submit} style={{ padding: 0 }}>
      {!initial.id && favs.length > 0 && <Row style={{ flexWrap: 'wrap' }}>{favs.map((t) => <Button key={t.id} type="button" size="sm" variant="outline" onClick={() => { setType(t.type); if (t.amount_paise != null) setAmount(String(t.amount_paise / 100)); if (t.account_id) setAccountId(t.account_id); setCategoryId(t.category_id ?? ''); setNote(t.note ?? t.name) }}>{t.name}</Button>)}</Row>}
      <Field>Type<Select value={type} onChange={(v) => { setType(v as TxType); setCategoryId('') }} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }, { value: 'transfer', label: 'Transfer' }]} /></Field>
      <Field>Amount (₹)<Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
      <Field>{type === 'transfer' ? 'From account' : 'Account'}<Select value={accountId} onChange={(v) => setAccountId(String(v))} options={acctOpts} /></Field>
      {type === 'transfer' ? <Field>To account<Select value={toId} onChange={(v) => setToId(String(v))} options={acctOpts} placeholder="Choose…" /></Field>
        : <Field>Category<Select value={categoryId} onChange={(v) => setCategoryId(String(v))} options={[{ value: '', label: 'None' }, ...cats.map((c) => ({ value: c.id, label: c.name }))]} /></Field>}
      <Field>Note<Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {allTags.filter((t) => !t.archived).length > 0 && <Field>Tags<Row style={{ flexWrap: 'wrap' }}>{allTags.filter((t) => !t.archived).map((t) => <Button key={t.id} type="button" size="sm" variant={tagIds.includes(t.id) ? 'primary' : 'outline'} onClick={() => setTagIds(tagIds.includes(t.id) ? tagIds.filter((x) => x !== t.id) : [...tagIds, t.id])}>{t.name}</Button>)}</Row></Field>}
      <Field>Date<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Row>{onDelete && <Button type="button" variant="destructive" onClick={onDelete}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Save</Button></Row>
    </Form>
  )
}

// ── Accounts ────────────────────────────────────────────────────────────────────────────────────
export function AccountsPage() {
  const f = useFinance(); const [edit, setEdit] = useState<Partial<Account> | null>(null); const del = useDeleteAccount()
  useAddDefault(() => setEdit({ type: 'bank' }))
  const rows = withBalances(f.accounts, f.txs); const active = rows.filter((a) => !a.archived)
  const net = active.reduce((s, a) => s + a.balance_paise, 0)
  const total = (list: typeof rows) => list.reduce((s, a) => s + a.balance_paise, 0)
  const mineOnly = active.filter((a) => a.type !== 'person_loan'); const people = active.filter((a) => a.type === 'person_loan')
  const have = total(mineOnly.filter((a) => a.balance_paise > 0))
  const owe = -total(mineOnly.filter((a) => a.balance_paise < 0))
  const owed = total(people.filter((a) => a.balance_paise > 0))
  const youOwePeople = -total(people.filter((a) => a.balance_paise < 0))
  const sel = rows.find((a) => a.id === edit?.id)
  const cat = (id: string | null) => f.cats.find((c) => c.id === id); const acct = (id: string | null) => f.accounts.find((a) => a.id === id)?.name ?? '—'
  const mine = sel ? f.txs.filter((t) => t.account_id === sel.id || t.to_account_id === sel.id).slice(0, 30) : []
  return (
    <Gate f={f}>
      <PageGrid>
        <GridFull><PageHead title="Accounts" subtitle="Balances across banks, cards, cash and wallets" actions={<Button onClick={() => setEdit({ type: 'bank' })}><Plus size={14} /> Add account</Button>} /></GridFull>
        <GridFull><KpiStrip>
          <KpiTile label="Net worth" value={formatMoney(net)} tone={net < 0 ? 'neg' : undefined} sub={rows.some((x) => x.archived) ? `${active.length} accounts · ${rows.length - active.length} archived` : `${active.length} accounts`} />
          <KpiTile label="You have" value={formatMoney(have)} tone="pos" sub="Bank, cash, investments" />
          <KpiTile label="You owe" value={formatMoney(owe)} tone={owe > 0 ? 'neg' : undefined} sub={youOwePeople > 0 ? `Cards and loans · ${formatMoney(youOwePeople)} to people` : 'Cards and loans'} />
          <KpiTile label="Owed to you" value={formatMoney(owed)} tone={owed > 0 ? 'pos' : undefined} sub="By people" />
        </KpiStrip></GridFull>
        <GridFull><SplitPane $right={440} $open={!!edit}>
          <Stack>
            {rows.length === 0 ? <EmptyState scene="finance" title="No accounts yet" description="Add one here, or turn on Finance sync on your phone to bring yours over." action={<Button onClick={() => setEdit({ type: 'bank' })}>Add account</Button>} /> : (
              ACCOUNT_GROUPS.map((g) => { const list = g.types.flatMap((t) => active.filter((a) => a.type === t)); if (list.length === 0) return null
                return <Panel key={g.title} title={g.title} subtitle={`${list.length} ${list.length === 1 ? 'account' : 'accounts'} · ${formatMoney(Math.abs(total(list)))}${g.title === 'What you owe' ? ' outstanding' : ''}`}>
                  <CardGrid $min={250}>{list.map((a) => <AccountRow key={a.id} a={a} on={a.id === edit?.id} onClick={() => setEdit(a)} />)}</CardGrid></Panel> })
            )}
            {rows.some((a) => a.archived) && <Panel title="Archived" subtitle="Not in totals"><CardGrid $min={250}>{rows.filter((a) => a.archived).map((a) => <AccountRow key={a.id} a={a} on={a.id === edit?.id} onClick={() => setEdit(a)} dim />)}</CardGrid></Panel>}
          </Stack>
          {edit ? <DetailPanel title={edit.id ? edit.name ?? 'Account' : 'New account'} onClose={() => setEdit(null)}>
            {sel && <KpiStrip $min={130}><KpiTile label="Balance" value={formatMoney(sel.balance_paise)} tone={sel.balance_paise < 0 ? 'neg' : undefined} /><KpiTile label="Transactions" value={String(f.txs.filter((t) => t.account_id === sel.id || t.to_account_id === sel.id).length)} /></KpiStrip>}
            <AccountForm key={edit.id ?? 'new'} initial={edit} onClose={() => setEdit(null)} onDelete={edit.id ? async () => { try { await del.mutateAsync(edit.id!); setEdit(null) } catch (e) { toast.error(errorText(e)) } } : undefined} />
            {sel && <><Eyebrow>Recent transactions</Eyebrow>{mine.length === 0 ? <Muted>No transactions on this account yet.</Muted> : mine.map((t) => <ListRow key={t.id}><CategoryIcon cat={cat(t.category_id)} size={26} fallback={t.type === 'transfer' ? <ArrowLeftRight /> : undefined} /><RowMain><Title>{txTitle(t) || cat(t.category_id)?.name || (t.type === 'transfer' ? `${acct(t.account_id)} → ${acct(t.to_account_id)}` : 'Transaction')}</Title><Muted>{shortDay(t.occurred_at)}</Muted></RowMain>
              <Amount $tone={t.type === 'income' || t.to_account_id === sel.id ? 'pos' : 'neg'}>{t.type === 'income' || t.to_account_id === sel.id ? '+' : '−'}{formatMoney(t.amount_paise)}</Amount></ListRow>)}</>}
          </DetailPanel> : null}
        </SplitPane></GridFull>
      </PageGrid>
    </Gate>
  )
}

const ACCOUNT_ICON: Record<AccountType, React.ReactNode> = { bank: <Landmark />, credit_card: <CreditCard />, cash: <Banknote />, wallet: <Wallet />, person_loan: <ArrowLeftRight />, investment: <TrendingUp />, deposit: <PiggyBank />, loan: <HandCoins />, other: <Folder /> }
function AccountRow({ a, onClick, dim, on }: { a: Account & { balance_paise: number }; onClick: () => void; dim?: boolean; on?: boolean }) {
  return (
    <RowCard data-click="1" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onClick()} onClick={onClick} style={{ opacity: dim ? 0.6 : 1, borderColor: on ? 'var(--ring)' : undefined }}>
      <Thumb>{ACCOUNT_ICON[a.type]}</Thumb>
      <RowMain><Title>{a.name}</Title><Muted>{ACCOUNT_TYPES.find((t) => t.value === a.type)?.label}{a.last4 ? ` · ••${a.last4}` : ''}</Muted></RowMain>
      <Amount $tone={a.balance_paise < 0 ? 'neg' : undefined}>{formatMoney(a.balance_paise)}</Amount>
    </RowCard>
  )
}

function AccountForm({ initial, onClose, onDelete }: { initial: Partial<Account>; onClose: () => void; onDelete?: () => void }) {
  const save = useSaveAccount()
  const [name, setName] = useState(initial.name ?? ''); const [type, setType] = useState<AccountType>(initial.type ?? 'bank')
  const [opening, setOpening] = useState(String((initial.opening_balance_paise ?? 0) / 100)); const [archived, setArchived] = useState(!!initial.archived)
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!name.trim()) return toast.error('Enter a name')
    try { await save.mutateAsync({ ...initial, name: name.trim(), type, opening_balance_paise: toPaise(Number(opening) || 0), currency: initial.currency ?? 'INR', archived, sort_order: initial.sort_order ?? 0 }); onClose() }
    catch (err) { toast.error(errorText(err)) }
  }
  return (
    <Form onSubmit={submit} style={{ padding: 0 }}>
      <Field>Name<Input value={name} onChange={(e) => setName(e.target.value)} autoFocus={!initial.id} /></Field>
      <Field>Type<Select value={type} onChange={(v) => setType(v as AccountType)} options={ACCOUNT_TYPES} /></Field>
      <Field>Opening balance (₹){type === 'credit_card' || type === 'person_loan' || type === 'loan' ? ' — negative if owed' : ''}<Input type="number" step="0.01" value={opening} onChange={(e) => setOpening(e.target.value)} /></Field>
      {initial.id && <Field><Row><input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} /> Archived</Row></Field>}
      <Row>{onDelete && <Button type="button" variant="destructive" onClick={onDelete}>Delete</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Save</Button></Row>
    </Form>
  )
}

// ── Plan (budgets + goals) ──────────────────────────────────────────────────────────────────────
/** A money cell that turns into an input on click; Enter / blur saves, Esc cancels. */
const MoneyBtn = styled.button`
  all:unset;cursor:text;font-variant-numeric:tabular-nums;font-weight:600;
  span{border-bottom:1px dashed currentColor;padding-bottom:1px;}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;border-radius:4px;}
  @media (pointer:coarse),(max-width:767px){display:inline-flex;align-items:center;justify-content:flex-end;min-height:44px;min-width:44px;}
`
function EditableMoney({ paise, onSave, label }: { paise: number; onSave: (p: number) => Promise<unknown> | void; label: string }) {
  const [v, setV] = useState<string | null>(null)
  if (v === null) return <MoneyBtn type="button" aria-label={`Edit ${label}`} onClick={() => setV(String(paise / 100))}><span>{formatMoney(paise)}</span></MoneyBtn>
  const commit = () => { const n = toPaise(Number(v)); setV(null); if (n > 0 && n !== paise) void act(Promise.resolve(onSave(n))) }
  return <Input autoFocus type="number" min="0" aria-label={label} value={v} style={{ width: 110, textAlign: 'right' }} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setV(null) }} />
}
export function PlanPage({ show }: { show: 'budgets' | 'goals' }) {
  const f = useFinance(); const [month, setMonth] = useState(monthKey(new Date()))
  const saveB = useSaveBudget(); const delB = useDeleteBudget(); const saveG = useSaveGoal(); const delG = useDeleteGoal(); const seed = useSeedCategories(); const contribute = useSaveContribution()
  const { start, end } = monthRange(month); const inMonth = f.txs.filter((t) => t.occurred_at >= start && t.occurred_at < end)
  const spend = new Map(breakdown(inMonth, f.cats, 'expense').map((s) => [s.key, s.value]))
  const [bCat, setBCat] = useState(''); const [bAmt, setBAmt] = useState(''); const [gName, setGName] = useState(''); const [gAmt, setGAmt] = useState(''); const [add, setAdd] = useState<Record<string, string>>({})
  const budgets = f.budgets.filter((b) => b.kind === 'expense' && (b.month == null || b.month === month))
  const expenseCats = f.cats.filter((c) => c.kind === 'expense' && !c.hidden)
  const overallB = budgets.find((b) => b.category_id == null); const totalSpent = sum(inMonth, 'expense')
  const openGoals = f.goals.filter((g) => !g.archived && !g.completed_at).length
  const goalsLine = openGoals ? `${openGoals} to save for` : 'Savings targets'
  const bcols: Col<(typeof budgets)[number]>[] = [
    { key: 'cat', header: 'Category', sort: (a, b) => (f.cats.find((c) => c.id === a.category_id)?.name ?? '').localeCompare(f.cats.find((c) => c.id === b.category_id)?.name ?? ''),
      render: (b) => { const c = f.cats.find((x) => x.id === b.category_id); const used = (b.category_id ? spend.get(b.category_id) ?? 0 : totalSpent) / b.amount_paise; return <Row style={{ gap: 10 }}><Ring value={used} size={40} stroke={3}><CategoryIcon cat={c} size={24} fallback={<Wallet />} /></Ring>{b.category_id ? c?.name : 'Overall'}</Row> } },
    { key: 'limit', header: 'Limit', align: 'right', sort: (a, b) => a.amount_paise - b.amount_paise, render: (b) => <EditableMoney paise={b.amount_paise} label={`${f.cats.find((c) => c.id === b.category_id)?.name ?? 'Overall'} limit`} onSave={(p) => saveB.mutateAsync({ ...b, amount_paise: p })} /> },
    { key: 'spent', header: 'Spent', hideBelow: 560, align: 'right', sort: (a, b) => (b.category_id ? spend.get(b.category_id) ?? 0 : totalSpent) - (a.category_id ? spend.get(a.category_id) ?? 0 : totalSpent), render: (b) => { const s = b.category_id ? spend.get(b.category_id) ?? 0 : totalSpent; return <Amount $tone={s > b.amount_paise ? 'neg' : undefined}>{formatMoney(s)}</Amount> } },
    { key: 'left', header: 'Left', align: 'right', render: (b) => { const l = b.amount_paise - (b.category_id ? spend.get(b.category_id) ?? 0 : totalSpent); return <Amount $tone={l < 0 ? 'neg' : 'pos'}>{formatMoney(l)}</Amount> } },
    { key: 'used', header: 'Used', hideBelow: 640, align: 'right', width: '80px', sort: (a, b) => (b.category_id ? spend.get(b.category_id) ?? 0 : totalSpent) / b.amount_paise - (a.category_id ? spend.get(a.category_id) ?? 0 : totalSpent) / a.amount_paise, render: (b) => { const s = b.category_id ? spend.get(b.category_id) ?? 0 : totalSpent; return <Amount $tone={s > b.amount_paise ? 'neg' : undefined}>{Math.round((s / b.amount_paise) * 100)}%</Amount> } },
    { key: 'rm', header: '', width: '60px', render: (b) => <Button size="sm" variant="ghost" aria-label="Remove budget" onClick={() => act(delB.mutateAsync(b.id))}><Trash2 size={14} /></Button> },
  ]
  return (
    <Gate f={f}>
      <PageGrid>
        <GridFull><PageHead title={show === 'goals' ? 'Goals' : 'Budgets'} subtitle={show === 'goals' ? goalsLine : overallB ? `${formatMoney(totalSpent)} of ${formatMoney(overallB.amount_paise)} in ${monthLabel(month)}` : monthLabel(month)} actions={show === 'budgets' ? <MonthNav value={month} onChange={setMonth} /> : undefined} /></GridFull>
        {show === 'budgets' && overallB && (() => {
          const used = totalSpent / overallB.amount_paise; const left = overallB.amount_paise - totalSpent
          const isNow = month === monthKey(new Date()); const days = new Date(start).getMonth() === new Date().getMonth() ? new Date(end - 1).getDate() - new Date().getDate() + 1 : 0
          return <GridFull><KpiStrip>
            <Panel span={0} flush><Row style={{ gap: 16, padding: 16 }}>
              <Ring value={used} size={84} stroke={8} marker={isNow ? new Date().getDate() / new Date(end - 1).getDate() : undefined}>{Math.round(used * 100)}%</Ring>
              <div><Amount $tone={left < 0 ? 'neg' : undefined}>{formatMoney(Math.abs(left))} {left < 0 ? 'over' : 'left'}</Amount><br /><Muted>of {formatMoney(overallB.amount_paise)}</Muted></div>
            </Row></Panel>
            <KpiTile label={`Spent · ${monthLabel(month)}`} value={formatMoney(totalSpent)} />
            <KpiTile label="You can spend a day" value={isNow && left > 0 && days > 0 ? formatMoney(Math.floor(left / days)) : '—'} />
            <KpiTile label="Days left" value={isNow ? String(days) : '—'} />
          </KpiStrip></GridFull>
        })()}
        {show === 'budgets' && <Panel flush title="Budgets" subtitle="Click a limit to edit it inline">
          <PanelState empty={budgets.length === 0} emptyTitle="No budgets yet" emptyHint="Add an overall monthly limit or one per category below.">
            <DataTable ariaLabel="Budgets" rows={budgets} cols={bcols} id={(b) => b.id} minWidth={640} />
          </PanelState>
          <div style={{ padding: '0 16px 16px' }}><Row>
            <div style={{ minWidth: 200 }}><Select value={bCat} onChange={(v) => setBCat(String(v))} placeholder="Category" options={[{ value: '', label: 'Overall' }, ...expenseCats.map((c) => ({ value: c.id, label: c.name }))]} /></div>
            <Input type="number" min="0" placeholder="Monthly limit ₹" style={{ maxWidth: 180 }} value={bAmt} onChange={(e) => setBAmt(e.target.value)} />
            <Button onClick={() => act(saveB.mutateAsync({ category_id: bCat || null, amount_paise: toPaise(Number(bAmt)), period: 'monthly', rollover: false, month: null, kind: 'expense' }).then(() => setBAmt('')))} disabled={!(Number(bAmt) > 0)}>Add budget</Button>
          </Row>
          {expenseCats.length === 0 && <Row style={{ marginTop: 8 }}><Muted>No categories yet.</Muted><Button size="sm" variant="outline" loading={seed.isPending} onClick={() => act(seed.mutateAsync())}>Load the default categories</Button></Row>}</div>
        </Panel>}
        {show === 'goals' && <Panel title="Goals" subtitle="Savings targets">
          {f.goals.filter((g) => !g.archived).length === 0 && <EmptyState scene="finance" title="No goals yet" description="Name a target below, then add money towards it." />}
          <CardGrid $min={280}>{f.goals.filter((g) => !g.archived).map((g) => { const saved = f.contribs.filter((c) => c.goal_id === g.id).reduce((s, c) => s + c.amount_paise, 0); const pct = Math.min(100, Math.round((saved / g.target_paise) * 100))
            return <RowCard key={g.id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10, padding: 14 }}>
              <Row><Title>{g.name}</Title><Spacer /><Ring value={saved / g.target_paise} size={44}>{pct}%</Ring><Button variant="ghost" size="sm" aria-label={`Remove ${g.name}`} onClick={() => act(delG.mutateAsync(g.id))}><Trash2 size={14} /></Button></Row>
              <Row><Amount>{formatMoney(saved)}</Amount><Muted>of</Muted><EditableMoney paise={g.target_paise} label={`${g.name} target`} onSave={(p) => saveG.mutateAsync({ ...g, target_paise: p })} /></Row>
              <Row><Input type="number" min="0" placeholder="Add ₹" aria-label={`Add money to ${g.name}`} value={add[g.id] ?? ''} onChange={(e) => setAdd({ ...add, [g.id]: e.target.value })} />
                <Button size="sm" variant="outline" disabled={!(Number(add[g.id]) > 0)} onClick={() => act(contribute.mutateAsync({ goal_id: g.id, amount_paise: toPaise(Number(add[g.id])), occurred_at: Date.now(), note: null } as never).then(() => setAdd({ ...add, [g.id]: '' })))}>Add</Button></Row>
            </RowCard> })}</CardGrid>
          <Row style={{ marginTop: 8 }}><Input placeholder="Goal name" value={gName} onChange={(e) => setGName(e.target.value)} /><Input type="number" min="0" placeholder="Target ₹" value={gAmt} onChange={(e) => setGAmt(e.target.value)} style={{ maxWidth: 160 }} />
            <Button disabled={!gName.trim() || !(Number(gAmt) > 0)} onClick={() => act(saveG.mutateAsync({ name: gName.trim(), icon: 'piggy-bank', color: 'teal', target_paise: toPaise(Number(gAmt)), archived: false, sort_order: 0, target_date: null, account_id: null, note: null, completed_at: null }).then(() => { setGName(''); setGAmt('') }))}>Add goal</Button></Row>
        </Panel>}
      </PageGrid>
    </Gate>
  )
}

// ── Stats ───────────────────────────────────────────────────────────────────────────────────────
export function StatsPage() {
  const f = useFinance(); const [month, setMonth] = useState(monthKey(new Date())); const [kind, setKind] = useState<Kind>('expense'); const palette = useSlicePalette()
  const { start, end } = monthRange(month); const inMonth = f.txs.filter((t) => t.occurred_at >= start && t.occurred_at < end)
  const rows = breakdown(inMonth, f.cats, kind); const total = rows.reduce((a, r) => a + r.value, 0)
  const colorOf = (key: string, i: number) => (key === '__none' ? '#8a8f98' : palette[i % palette.length])
  const trend = trend6(f.txs, month, kind); const withData = trend.filter((t) => t.value > 0).length
  const top = rows.find((r) => r.key !== '__none') ?? rows[0]
  const named = rows.filter((r) => r.key !== '__none').length
  return (
    <Gate f={f}>
      <PageGrid>
        <GridFull><PageHead title="Stats" subtitle={`${kind === 'expense' ? 'Spending' : 'Income'} in ${monthLabel(month)}`} actions={<><SegmentedControl value={kind} onChange={(v) => setKind(v as Kind)} options={[{ value: 'expense', label: 'Expenses' }, { value: 'income', label: 'Income' }]} /><MonthNav value={month} onChange={setMonth} /></>} /></GridFull>
        <GridFull><KpiStrip>
          <KpiTile label={`Total ${kind}`} value={formatMoney(total)} sub={monthLabel(month)} spark={trend.map((t) => t.value)} />
          <KpiTile label="Top category" value={top ? top.label : '—'} sub={top ? `${formatMoney(top.value)} · ${Math.round((top.value / total) * 100)}%` : undefined} />
          <KpiTile label="Categories" value={String(named)} sub={rows.some((r) => r.key === '__none') ? 'plus uncategorised' : 'with activity'} />
          <KpiTile label="Monthly average" value={formatMoney(Math.round(trend.reduce((a, t) => a + t.value, 0) / 6))} sub="Last 6 months" />
        </KpiStrip></GridFull>
        <Panel span={5} title="Categories" subtitle="Hover a slice for its share">
          {rows.length === 0 ? <EmptyState title="Nothing to show this month" description="Pick another month, or add transactions." /> : <Stack style={{ alignItems: 'center' }}>
            <Donut slices={rows.slice(0, 8).map((r, i) => ({ key: r.key, label: r.label, value: r.value, color: colorOf(r.key, i) }))} total={total} centre={<><Eyebrow>Total {kind}</Eyebrow><b style={{ fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>{formatMoney(total)}</b></>} />
            <Legend>{rows.slice(0, 8).map((r, i) => <span key={r.key}><i style={{ background: colorOf(r.key, i) }} />{r.label}</span>)}</Legend></Stack>}
        </Panel>
        <Panel span={7} title="Trend" subtitle={withData < 6 ? `${withData} of 6 months have ${kind === 'expense' ? 'spending' : 'income'} logged` : 'Last 6 months'}>
          <BarChart data={trend} highlight={month} full={formatMoney} />
          {withData === 0 && <Muted>No {kind} in these six months yet.</Muted>}
        </Panel>
        <Panel span={12} title="Ranked" subtitle={`${rows.length} ${rows.length === 1 ? 'category' : 'categories'}`}>
          {rows.length === 0 ? <Muted>Nothing to rank this month.</Muted> : <CardGrid $min={340}>{rows.map((r, i) =>
            <RowCard key={r.key}><CategoryIcon cat={r.cat} size={38} />
              <RowMain><Title>{r.label}</Title><Bar $pct={(r.value / total) * 100} $color={colorOf(r.key, i)} /></RowMain><Pill>{Math.round((r.value / total) * 100)}%</Pill><Amount>{formatMoney(r.value)}</Amount></RowCard>)}</CardGrid>}
        </Panel>
      </PageGrid>
    </Gate>
  )
}
