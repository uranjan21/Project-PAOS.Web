import { Fragment, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@ct/shared/lib/supabase'
import { Button, EmptyState, ErrorState, Input, Select, Sheet, SkeletonPage } from '@ledgr/ui'
import { Users } from '@ct/shared/icons'
import { Amount, CardGrid, Eyebrow, Field, Form, GridFull, KpiStrip, KpiTile, ListRow, Muted, PageGrid, PageHead, Panel, Row, RowCard, RowMain, Spacer, SplitPane, Stack, Thumb, Title } from './ui'
import { DetailPanel, Placeholder } from './desk'
import { formatMoney, loadError, toPaise, useAccountsRaw, useAllTransactions, useCategories, useSaveAccount, useSaveTransaction, withBalances } from './data'
import { errorText } from '@ct/shared/lib/utils'
import {
  memberNets, resolveSplit, simplifyDebts, useGExpenses, useGLinks, useGPayers, useGroupActions, useGroups, useGSettlements,
  useGShares, useMembers, type Group, type SplitType,
} from './groups'

const run = async (p: Promise<unknown>) => { try { await p } catch (e) { toast.error(errorText(e)) } }
const inDate = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const day = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// ── People (person_loan accounts that aren't a group's account) ────────────────────────────────
export function PeoplePage() {
  const accts = useAccountsRaw(); const txs = useAllTransactions(); const groups = useGroups(); const qc = useQueryClient()
  const [open, setOpen] = useState<{ id: string; name: string } | null>(null)
  const [name, setName] = useState('')
  const saveAccount = useSaveAccount()
  if (accts.isLoading || txs.isLoading) return <SkeletonPage />
  if (loadError([accts])) return <ErrorState title="Couldn’t load People" description={errorText(accts.error)} />
  const groupAccts = new Set((groups.data ?? []).map((g) => g.account_id))
  const people = withBalances(accts.data ?? [], txs.data ?? []).filter((a) => a.type === 'person_loan' && !groupAccts.has(a.id) && !a.archived)
  const owed = people.filter((p) => p.balance_paise > 0).reduce((s, p) => s + p.balance_paise, 0)
  const owe = people.filter((p) => p.balance_paise < 0).reduce((s, p) => s - p.balance_paise, 0)
  const mine = (accts.data ?? []).filter((a) => a.type !== 'person_loan' && !a.archived)
  const pd = people.find((p) => p.id === open?.id)
  const all = open ? (txs.data ?? []).filter((t) => t.account_id === open.id || t.to_account_id === open.id) : []
  const history = all.slice(0, 30)
  return (
    <PageGrid>
      <GridFull><PageHead title="Lent & borrowed" subtitle={owed > 0 ? `${formatMoney(owed)} owed to you` : owe > 0 ? `You owe ${formatMoney(owe)}` : 'All settled'} /></GridFull>
      <GridFull><KpiStrip>
        <KpiTile label="Owed to you" value={formatMoney(owed)} tone={owed > 0 ? 'pos' : undefined} sub="People who owe you" />
        <KpiTile label="You owe" value={formatMoney(owe)} tone={owe > 0 ? 'neg' : undefined} sub="People you owe" />
        <KpiTile label="People" value={String(people.length)} sub="In your ledger" />
      </KpiStrip></GridFull>
      <GridFull><SplitPane $right={420} $open={!!open}>
        <Panel span={0} title="People" subtitle="Select someone to record a lend, borrow or repayment">
          {people.length === 0 && <EmptyState scene="meadow" title="Nobody yet" description="Add someone you lend to or borrow from." />}
          {([['They owe you', people.filter((p) => p.balance_paise > 0)], ['You owe them', people.filter((p) => p.balance_paise < 0)], ['Settled', people.filter((p) => p.balance_paise === 0)]] as const).map(([heading, list]) => list.length === 0 ? null : <Fragment key={heading}>
            <Eyebrow>{heading}</Eyebrow>
            <CardGrid $min={280}>{list.map((p) => <RowCard key={p.id} data-click="1" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen({ id: p.id, name: p.name })} onClick={() => setOpen({ id: p.id, name: p.name })} style={{ borderColor: open?.id === p.id ? 'var(--ring)' : undefined }}><Thumb>{p.name.charAt(0).toUpperCase()}</Thumb><RowMain><Title>{p.name}</Title>
              <Muted>{p.balance_paise > 0 ? 'owes you' : p.balance_paise < 0 ? 'you owe' : 'settled'}</Muted></RowMain><Amount $tone={p.balance_paise < 0 ? 'neg' : p.balance_paise > 0 ? 'pos' : undefined}>{formatMoney(Math.abs(p.balance_paise))}</Amount></RowCard>)}</CardGrid>
          </Fragment>)}
          <Row><Input placeholder="Add a person" value={name} onChange={(e) => setName(e.target.value)} />
            <Button disabled={!name.trim()} onClick={() => run((async () => {
              const t = Date.now()
              const { error } = await supabase.schema('finance').from('accounts').insert({ id: crypto.randomUUID(), name: name.trim(), type: 'person_loan', opening_balance_paise: 0, currency: 'INR', archived: false, sort_order: 0, created_at: t, updated_at: t, deleted_at: null })
              if (error) throw error
              setName(''); await qc.invalidateQueries({ queryKey: ['fin'] })
            })())}>Add</Button></Row>
        </Panel>
        {open ? <DetailPanel title={open.name} onClose={() => setOpen(null)}>
          {pd && <>
            <Title>{pd.balance_paise > 0 ? `${open.name} owes you ${formatMoney(pd.balance_paise)}` : pd.balance_paise < 0 ? `You owe ${open.name} ${formatMoney(-pd.balance_paise)}` : `You and ${open.name} are settled`}</Title>
            <KpiStrip $min={110}>
              <KpiTile label="You gave" value={formatMoney(all.filter((t) => t.to_account_id === open.id).reduce((s, t) => s + t.amount_paise, 0))} />
              <KpiTile label="You got" value={formatMoney(all.filter((t) => t.account_id === open.id).reduce((s, t) => s + t.amount_paise, 0))} />
              <KpiTile label="Entries" value={String(all.length)} />
            </KpiStrip>
          </>}
          <PersonForm key={open.id} person={open} balance={pd?.balance_paise ?? 0} mine={mine} />
          <Eyebrow>History</Eyebrow>
          {history.length === 0 ? <Muted>No entries yet.</Muted> : history.map((t) => <ListRow key={t.id}><RowMain><Title>{t.to_account_id === open.id ? 'You gave' : t.type === 'expense' ? 'They paid for you' : 'You got'}</Title><Muted>{day(t.occurred_at)}{t.note ? ` · ${t.note}` : ''}</Muted></RowMain><Amount>{formatMoney(t.amount_paise)}</Amount></ListRow>)}
          <Field>Change type<Select value="person_loan" onChange={(v) => { const a = (accts.data ?? []).find((x) => x.id === open.id); if (a && v !== 'person_loan') void run(saveAccount.mutateAsync({ ...a, type: v as typeof a.type }).then(() => { toast.success(`${a.name} moved to Accounts`); setOpen(null) })) }}
            options={[{ value: 'person_loan', label: 'Person (lent / borrowed)' }, { value: 'loan', label: 'Loan' }, { value: 'credit_card', label: 'Credit card' }, { value: 'bank', label: 'Bank' }, { value: 'other', label: 'Other' }]} /></Field>
        </DetailPanel> : null}
      </SplitPane></GridFull>
    </PageGrid>
  )
}

function PersonForm({ person, balance, mine }: { person: { id: string; name: string }; balance: number; mine: { id: string; name: string }[] }) {
  const actions = useGroupActions(); const save = useSaveTransaction()
  const cats = (useCategories().data ?? []).filter((c) => c.kind === 'expense' && !c.hidden)
  const [side, setSide] = useState<'gave' | 'got' | null>(null); const [amount, setAmount] = useState(''); const [acct, setAcct] = useState(''); const [note, setNote] = useState(''); const [cat, setCat] = useState(''); const [paidForMe, setPaidForMe] = useState(false)
  const account = acct || mine[0]?.id || ''
  const paise = toPaise(Number(amount) || 0)
  const forMe = side === 'got' && paidForMe
  const after = balance + (side === 'gave' ? paise : -paise)
  const start = (next: 'gave' | 'got', value = '') => { setSide(next); setAmount(value); setPaidForMe(false) }
  const done = () => { setSide(null); setAmount(''); setNote('') }
  const submit = () => {
    if (forMe) return save.mutateAsync({ id: crypto.randomUUID(), type: 'expense', amount_paise: paise, currency: 'INR', account_id: person.id, to_account_id: null, category_id: cat || null, note: note.trim() || null, occurred_at: Date.now(), status: 'confirmed', source: 'manual' } as never)
    const action = side === 'gave' ? (balance < 0 ? 'payBack' : 'lend') : (balance > 0 ? 'gotBack' : 'borrow')
    return actions.personMove(person.id, account, action, paise, note.trim() || null)
  }
  return (
    <>
      <Row>
        <Button type="button" variant={side === 'gave' ? 'primary' : 'outline'} onClick={() => start('gave')}>You gave</Button>
        <Button type="button" variant={side === 'got' ? 'primary' : 'outline'} onClick={() => start('got')}>You got</Button>
        <Spacer />
        {balance !== 0 && <Button type="button" variant="ghost" onClick={() => start(balance > 0 ? 'got' : 'gave', String(Math.abs(balance) / 100))}>Settle up</Button>}
      </Row>
      {side && <Form onSubmit={(e) => { e.preventDefault(); return run(submit().then(done)) }} style={{ padding: 0 }}>
        <Field>Amount (₹)<Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
        {side === 'got' && <Field><Row><input type="checkbox" checked={paidForMe} onChange={(e) => setPaidForMe(e.target.checked)} /> They paid for me</Row></Field>}
        {forMe ? <Field>Category<Select value={cat} onChange={(v) => setCat(String(v))} options={[{ value: '', label: 'None' }, ...cats.map((c) => ({ value: c.id, label: c.name }))]} /></Field>
          : <Field>{side === 'gave' ? 'Paid from' : 'Received in'}<Select value={account} onChange={(v) => setAcct(String(v))} options={mine.map((a) => ({ value: a.id, label: a.name }))} /></Field>}
        <Field>Note<Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {paise > 0 && <Muted>{after > 0 ? `After this, ${person.name} owes you ${formatMoney(after)}` : after < 0 ? `After this, you owe ${person.name} ${formatMoney(-after)}` : 'After this, you’re settled'}</Muted>}
        <Row><Spacer /><Button type="button" variant="ghost" onClick={done}>Cancel</Button><Button type="submit" disabled={!(paise > 0) || (!forMe && !account)}>Save</Button></Row>
      </Form>}
    </>
  )
}

// ── Groups ──────────────────────────────────────────────────────────────────────────────────────
export function GroupsPage() {
  const groups = useGroups(); const members = useMembers(); const exps = useGExpenses(); const payers = useGPayers(); const shares = useGShares(); const sets = useGSettlements()
  const actions = useGroupActions(); const [sel, setSel] = useState<string | null>(null); const [creating, setCreating] = useState(false)
  const [name, setName] = useState(''); const [people, setPeople] = useState('')
  const loading = [groups, members, exps, payers, shares, sets].some((x) => x.isLoading); const error = loadError([groups, members, exps, payers, shares, sets])
  const nets = useMemo(() => {
    const out = new Map<string, number>()
    for (const g of groups.data ?? []) {
      const ms = (members.data ?? []).filter((m) => m.group_id === g.id); const me = ms.find((m) => m.is_me)
      const ex = (exps.data ?? []).filter((e) => e.group_id === g.id).map((e) => ({ payers: (payers.data ?? []).filter((p) => p.expense_id === e.id), shares: (shares.data ?? []).filter((s) => s.expense_id === e.id) }))
      const n = memberNets(ms.map((m) => m.id), ex, (sets.data ?? []).filter((s) => s.group_id === g.id)); out.set(g.id, me ? n.get(me.id) ?? 0 : 0)
    }
    return out
  }, [groups.data, members.data, exps.data, payers.data, shares.data, sets.data])
  if (loading) return <SkeletonPage />
  if (error) return <ErrorState title="Couldn’t load Groups" description={errorText(error)} />
  const group = (groups.data ?? []).find((g) => g.id === sel)
  const list = (groups.data ?? []).filter((g) => !g.archived)
  return (
    <PageGrid>
      <GridFull><PageHead title="Groups" subtitle="Split trips, flats and dinners" actions={<Button onClick={() => setCreating(true)}>New group</Button>} /></GridFull>
      {list.length === 0 ? <GridFull><EmptyState title="No groups yet" description="Split trips, flats and dinners. Groups made on your phone appear here once Finance sync is on." action={<Button onClick={() => setCreating(true)}>New group</Button>} /></GridFull> : (
        <GridFull><SplitPane $left={360}>
          <Panel span={0} title="Your groups" subtitle={`${list.length} group${list.length === 1 ? '' : 's'}`}><Stack style={{ gap: 8 }}>{list.map((g) => { const n = nets.get(g.id) ?? 0
            return <RowCard key={g.id} data-click="1" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSel(g.id)} onClick={() => setSel(g.id)} style={{ borderColor: sel === g.id ? 'var(--ring)' : undefined }}><Thumb><Users /></Thumb><RowMain><Title>{g.name}</Title><Muted>{(members.data ?? []).filter((m) => m.group_id === g.id).length} people{g.shared ? ' · shared' : ''} · {n > 0 ? 'you’re owed' : n < 0 ? 'you owe' : 'settled'}</Muted></RowMain>
              <Amount $tone={n < 0 ? 'neg' : n > 0 ? 'pos' : undefined}>{formatMoney(Math.abs(n))}</Amount></RowCard> })}</Stack></Panel>
          {group ? <GroupDetail key={group.id} group={group} onBack={() => setSel(null)} /> : <Placeholder>Select a group to see balances, activity and to add an expense.</Placeholder>}
        </SplitPane></GridFull>)}
      <Sheet open={creating} onOpenChange={setCreating} title="New group">
        <Form onSubmit={(e) => { e.preventDefault(); return run(actions.createGroup(name, people.split(',').map((s) => s.trim()).filter(Boolean)).then((id) => { setCreating(false); setName(''); setPeople(''); setSel(id) })) }}>
          <Field>Name<Input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
          <Field>Other people (comma separated)<Input value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Asha, Ravi" /></Field>
          <Row><Spacer /><Button type="button" variant="ghost" onClick={() => setCreating(false)}>Cancel</Button><Button type="submit" disabled={!name.trim()}>Create</Button></Row>
        </Form>
      </Sheet>
    </PageGrid>
  )
}

function GroupDetail({ group, onBack }: { group: Group; onBack: () => void }) {
  const members = (useMembers().data ?? []).filter((m) => m.group_id === group.id); const exps = (useGExpenses().data ?? []).filter((e) => e.group_id === group.id)
  const payers = useGPayers().data ?? []; const shares = useGShares().data ?? []; const sets = (useGSettlements().data ?? []).filter((s) => s.group_id === group.id)
  const links = useGLinks().data ?? []; const actions = useGroupActions(); const accts = useAccountsRaw().data ?? []; const cats = useCategories().data ?? []
  const [adding, setAdding] = useState(false); const [settling, setSettling] = useState(false)
  const me = members.find((m) => m.is_me); const nameOf = (id: string) => (id === me?.id ? 'You' : members.find((m) => m.id === id)?.name ?? 'Someone')
  const money = exps.map((e) => ({ payers: payers.filter((p) => p.expense_id === e.id), shares: shares.filter((s) => s.expense_id === e.id) }))
  const nets = memberNets(members.map((m) => m.id), money, sets); const debts = simplifyDebts(nets, members.map((m) => m.id))
  const activity = [...exps.map((e) => ({ k: 'e' as const, t: e.occurred_at, e })), ...sets.map((s) => ({ k: 's' as const, t: s.occurred_at, s }))].sort((a, b) => b.t - a.t)
  const readOnly = group.shared
  if (!me) return <ErrorState title="This group has no “you” member" />
  const mineAccts = accts.filter((a) => a.type !== 'person_loan' && !a.archived)
  const myNet = nets.get(me.id) ?? 0
  return (
    <Stack>
      <Row><Title style={{ fontSize: 20 }}>{group.name}</Title><Spacer />
        {!readOnly && <><Button variant="outline" onClick={() => setSettling(true)}>Settle up</Button><Button onClick={() => setAdding(true)}>Add expense</Button></>}<Button variant="ghost" size="sm" onClick={onBack}>Close</Button></Row>
      {readOnly && <Muted>This group is shared with other people. Edit it on the phone; changes sync here.</Muted>}
      <KpiStrip $min={150}>
        <KpiTile label="Your balance" value={formatMoney(myNet, { signed: true })} tone={myNet < 0 ? 'neg' : myNet > 0 ? 'pos' : undefined} sub={myNet > 0 ? 'You’re owed' : myNet < 0 ? 'You owe' : 'Settled'} />
        <KpiTile label="People" value={String(members.length)} />
        <KpiTile label="Expenses" value={String(exps.length)} sub={`${sets.length} settlement${sets.length === 1 ? '' : 's'}`} />
      </KpiStrip>
      <Panel span={0} title="Balances">
        {members.map((m) => { const n = nets.get(m.id) ?? 0; return <ListRow key={m.id}><RowMain><Title>{nameOf(m.id)}</Title></RowMain><Muted>{n > 0 ? 'is owed' : n < 0 ? 'owes' : 'settled'}</Muted><Amount $tone={n < 0 ? 'neg' : n > 0 ? 'pos' : undefined}>{formatMoney(Math.abs(n))}</Amount></ListRow> })}
        {debts.length > 0 && <ListRow><Stack><Eyebrow>Suggested payments</Eyebrow>{debts.map((d, i) => <div key={i}>{nameOf(d.from)} → {nameOf(d.to)}: <Amount>{formatMoney(d.amountPaise)}</Amount></div>)}</Stack></ListRow>}
      </Panel>
      <Panel span={0} title="Activity">
        {activity.length === 0 && <Muted>No expenses yet.</Muted>}
        {activity.map((a) => a.k === 'e'
          ? <ListRow key={a.e.id}><RowMain><Title>{a.e.description}</Title><Muted>{day(a.e.occurred_at)} · paid by {payers.filter((p) => p.expense_id === a.e.id).map((p) => nameOf(p.member_id)).join(', ')}</Muted></RowMain><Amount>{formatMoney(a.e.amount_paise)}</Amount>
            {!readOnly && <Button size="sm" variant="ghost" onClick={() => run(actions.deleteExpense(a.e.id, links))}>Delete</Button>}</ListRow>
          : <ListRow key={a.s.id}><RowMain><Title>{nameOf(a.s.from_member_id)} paid {nameOf(a.s.to_member_id)}</Title><Muted>{day(a.s.occurred_at)} · settlement</Muted></RowMain><Amount>{formatMoney(a.s.amount_paise)}</Amount>
            {!readOnly && <Button size="sm" variant="ghost" onClick={() => run(actions.deleteSettlement(a.s.id, links))}>Delete</Button>}</ListRow>)}
      </Panel>
      <Sheet open={adding} onOpenChange={setAdding} title="Add expense">{adding && <ExpenseForm group={group} me={me} members={members} accts={mineAccts} cats={cats.filter((c) => c.kind === 'expense' && !c.hidden)} onDone={() => setAdding(false)} />}</Sheet>
      <Sheet open={settling} onOpenChange={setSettling} title="Settle up">{settling && <SettleForm group={group} me={me} members={members} accts={mineAccts} suggested={debts.find((d) => d.from === me.id || d.to === me.id) ?? debts[0]} onDone={() => setSettling(false)} />}</Sheet>
    </Stack>
  )
}

type M = { id: string; name: string; is_me: boolean }
function ExpenseForm({ group, me, members, accts, cats, onDone }: { group: Group; me: M; members: M[]; accts: { id: string; name: string }[]; cats: { id: string; name: string }[]; onDone: () => void }) {
  const actions = useGroupActions()
  const [desc, setDesc] = useState(''); const [amount, setAmount] = useState(''); const [date, setDate] = useState(inDate(Date.now())); const [cat, setCat] = useState(''); const [acct, setAcct] = useState(accts[0]?.id ?? '')
  const [payer, setPayer] = useState(me.id); const [type, setType] = useState<SplitType>('equal')
  const [incl, setIncl] = useState<Record<string, boolean>>(Object.fromEntries(members.map((m) => [m.id, true]))); const [vals, setVals] = useState<Record<string, string>>({})
  const total = toPaise(Number(amount))
  const label = (m: M) => (m.is_me ? 'You' : m.name)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!desc.trim()) return toast.error('Add a description.')
    const r = resolveSplit(total, type, members.filter((m) => incl[m.id]).map((m) => ({ memberId: m.id, input: vals[m.id] ?? '' })))
    if (!r.ok) return toast.error(r.error)
    await run(actions.addExpense(group, me as never, { description: desc, amountPaise: total, occurredAt: new Date(`${date}T12:00:00`).getTime(), categoryId: cat || null, splitType: type,
      payers: [{ member_id: payer, amount_paise: total }], shares: r.rows, paidFromAccountId: acct || null }).then(onDone))
  }
  return (
    <Form onSubmit={submit}>
      <Field>Description<Input value={desc} onChange={(e) => setDesc(e.target.value)} autoFocus /></Field>
      <Field>Amount (₹)<Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field>Date<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field>Paid by<Select value={payer} onChange={(v) => setPayer(String(v))} options={members.map((m) => ({ value: m.id, label: label(m) }))} /></Field>
      {payer === me.id && <Field>Paid from<Select value={acct} onChange={(v) => setAcct(String(v))} options={accts.map((a) => ({ value: a.id, label: a.name }))} /></Field>}
      <Field>Category for your share<Select value={cat} onChange={(v) => setCat(String(v))} options={[{ value: '', label: 'Choose…' }, ...cats.map((c) => ({ value: c.id, label: c.name }))]} /></Field>
      <Field>Split<Select value={type} onChange={(v) => setType(v as SplitType)} options={[{ value: 'equal', label: 'Equally' }, { value: 'exact', label: 'Exact amounts' }, { value: 'percent', label: 'Percentages' }, { value: 'shares', label: 'Shares' }]} /></Field>
      {members.map((m) => <Row key={m.id}><input type="checkbox" checked={!!incl[m.id]} onChange={(e) => setIncl({ ...incl, [m.id]: e.target.checked })} /><span style={{ flex: 1 }}>{label(m)}</span>
        {type !== 'equal' && incl[m.id] && <Input style={{ maxWidth: 110 }} type="number" min="0" step="0.01" value={vals[m.id] ?? ''} onChange={(e) => setVals({ ...vals, [m.id]: e.target.value })} aria-label={`${label(m)} ${type}`} />}</Row>)}
      <Row><Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit">Save</Button></Row>
    </Form>
  )
}

function SettleForm({ group, me, members, accts, suggested, onDone }: { group: Group; me: M; members: M[]; accts: { id: string; name: string }[]; suggested?: { from: string; to: string; amountPaise: number }; onDone: () => void }) {
  const actions = useGroupActions(); const label = (m: M) => (m.is_me ? 'You' : m.name)
  const [from, setFrom] = useState(suggested?.from ?? me.id); const [to, setTo] = useState(suggested?.to ?? members.find((m) => m.id !== me.id)?.id ?? '')
  const [amount, setAmount] = useState(suggested ? String(suggested.amountPaise / 100) : ''); const [acct, setAcct] = useState(accts[0]?.id ?? ''); const [date, setDate] = useState(inDate(Date.now()))
  const nm = (id: string) => label(members.find((m) => m.id === id)!)
  return (
    <Form onSubmit={(e) => { e.preventDefault(); if (from === to) return toast.error('Pick two different people.'); return run(actions.addSettlement(group, me as never, { fromId: from, toId: to, amountPaise: toPaise(Number(amount)), occurredAt: new Date(`${date}T12:00:00`).getTime(), accountId: acct || null, note: null, fromName: nm(from), toName: nm(to) }).then(onDone)) }}>
      <Field>Who paid<Select value={from} onChange={(v) => setFrom(String(v))} options={members.map((m) => ({ value: m.id, label: label(m) }))} /></Field>
      <Field>Paid to<Select value={to} onChange={(v) => setTo(String(v))} options={members.map((m) => ({ value: m.id, label: label(m) }))} /></Field>
      <Field>Amount (₹)<Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      {(from === me.id || to === me.id) && <Field>Your account<Select value={acct} onChange={(v) => setAcct(String(v))} options={accts.map((a) => ({ value: a.id, label: a.name }))} /></Field>}
      <Field>Date<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Row><Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!(Number(amount) > 0)}>Save</Button></Row>
    </Form>
  )
}
