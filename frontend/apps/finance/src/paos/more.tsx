import { useState } from 'react'
import { toast } from 'sonner'
import { Button, Card, EmptyState, Input, Select, SegmentedControl } from '@ledgr/ui'
import { Amount, Eyebrow, GridFull, KpiStrip, KpiTile, Muted, ListRow, PageGrid, PageHead, Panel, Row, RowMain, Spacer, Stack, Title } from './ui'
import { errorText } from '@ct/shared/lib/utils'
import {
  formatMoney, toPaise, useAccountsRaw, useCategories, useDeleteRecurring, useDeleteTag, useDeleteTemplate, usePostRecurring,
  useRecurring, useSaveCategory, useSaveRecurring, useSaveTag, useSaveTemplate, useSeedCategories, useTags, useTemplates,
  type Frequency, type TxType,
} from './data'
import { todayKey } from './planner'

const act = async (p: Promise<unknown>) => { try { await p } catch (e) { toast.error(errorText(e)) } }
const dateStr = (ms: number | null) => (ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

export function BillsPage() {
  return <RecurringSection />
}

export function MorePage() {
  const [tab, setTab] = useState<'favourites' | 'tags' | 'categories'>('favourites')
  return (
    <Stack>
      <SegmentedControl value={tab} onChange={(v) => setTab(v as typeof tab)}
        options={[{ value: 'favourites', label: 'Favourites' }, { value: 'tags', label: 'Tags' }, { value: 'categories', label: 'Categories' }]} />
      {tab === 'favourites' && <FavouritesSection />}
      {tab === 'tags' && <TagsSection />}
      {tab === 'categories' && <CategoriesSection />}
    </Stack>
  )
}

function RecurringSection() {
  const rules = useRecurring().data ?? []; const accts = useAccountsRaw().data ?? []; const cats = useCategories().data ?? []
  const save = useSaveRecurring(); const del = useDeleteRecurring(); const post = usePostRecurring()
  const [f, setF] = useState({ name: '', type: 'expense' as TxType, amount: '', account: '', category: '', freq: 'monthly' as Frequency, interval: '1', start: todayKey(), total: '' })
  const due = rules.filter((r) => r.active && r.next_at != null && r.next_at <= Date.now())
  const acct = accts.find((a) => a.id === f.account)?.id ?? accts[0]?.id ?? ''
  const active = rules.filter((r) => r.active)
  const outgo = active.filter((r) => r.type !== 'income' && r.next_at != null && r.next_at <= Date.now() + 30 * 86_400_000)
  const total = (list: typeof rules) => formatMoney(list.reduce((s, r) => s + r.amount_paise, 0))
  return (
    <PageGrid>
      <GridFull><PageHead title="Bills & EMIs" subtitle="Rent, EMIs, subscriptions and salary" /></GridFull>
      <GridFull><KpiStrip>
        <KpiTile label="Due now" value={total(due)} sub={due.length ? `${due.length} to confirm` : 'Nothing waiting'} />
        <KpiTile label="Next 30 days" value={total(outgo)} sub={`${outgo.length} to pay, overdue included`} />
        <KpiTile label="Repeating" value={String(active.length)} sub={rules.length > active.length ? `${rules.length - active.length} paused` : 'All active'} />
      </KpiStrip></GridFull>
      <Panel span={7} title="Rules" subtitle="Confirm what is due, pause or remove the rest"><Stack>
      {due.length > 0 && <Card><Stack><Eyebrow>Due now</Eyebrow>
        {due.map((r) => <Row key={r.id}><RowMain><Title>{r.name}</Title><Muted>Due {dateStr(r.next_at)}</Muted></RowMain><Amount>{formatMoney(r.amount_paise)}</Amount>
          <Button size="sm" onClick={() => act(post.mutateAsync({ rule: r, post: true }))}>Post</Button>
          <Button size="sm" variant="ghost" onClick={() => act(post.mutateAsync({ rule: r, post: false }))}>Skip</Button></Row>)}</Stack></Card>}
      <div>
        {rules.length === 0 && <ListRow><Muted>No recurring rules yet (rent, EMIs, subscriptions, salary).</Muted></ListRow>}
        {rules.map((r) => <ListRow key={r.id} style={{ opacity: r.active ? 1 : 0.55 }}><RowMain><Title>{r.name}</Title>
          <Muted>{r.type} · every {r.interval > 1 ? `${r.interval} ` : ''}{r.frequency.replace('ly', r.interval > 1 ? 's' : '')} · next {dateStr(r.next_at)}{r.installments_total ? ` · ${r.installments_done}/${r.installments_total}` : ''}</Muted></RowMain>
          <Amount>{formatMoney(r.amount_paise)}</Amount>
          <Button size="sm" variant="ghost" onClick={() => act(save.mutateAsync({ ...r, active: !r.active }))}>{r.active ? 'Pause' : 'Resume'}</Button>
          <Button size="sm" variant="ghost" onClick={() => act(del.mutateAsync(r.id))}>Remove</Button></ListRow>)}
      </div>
      </Stack></Panel>
      <Panel span={5} title="New rule"><Stack>
        <Row><Input placeholder="Name (e.g. Rent)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input type="number" min="0" placeholder="Amount ₹" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Row>
        <Row><Select value={f.type} onChange={(v) => setF({ ...f, type: v as TxType })} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />
          <Select value={acct} onChange={(v) => setF({ ...f, account: String(v) })} options={accts.map((a) => ({ value: a.id, label: a.name }))} placeholder="Account" />
          <Select value={f.category} onChange={(v) => setF({ ...f, category: String(v) })} options={[{ value: '', label: 'No category' }, ...cats.filter((c) => c.kind === f.type).map((c) => ({ value: c.id, label: c.name }))]} /></Row>
        <Row style={{ flexWrap: 'wrap' }}><Select value={f.freq} onChange={(v) => setF({ ...f, freq: v as Frequency })} options={['daily', 'weekly', 'monthly', 'yearly'].map((x) => ({ value: x, label: x }))} />
          <Input type="number" min="1" style={{ maxWidth: 90 }} value={f.interval} onChange={(e) => setF({ ...f, interval: e.target.value })} aria-label="Every N" />
          <Input type="date" aria-label="Start date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
          <Input type="number" min="1" placeholder="EMIs (optional)" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value })} /></Row>
        <Row><Spacer /><Button disabled={!f.name.trim() || !(Number(f.amount) > 0) || !acct}
          onClick={() => act(save.mutateAsync({ name: f.name.trim(), type: f.type, amount_paise: toPaise(Number(f.amount)), account_id: acct, to_account_id: null,
            category_id: f.category || null, note: null, frequency: f.freq, interval: Math.max(1, Number(f.interval) || 1), start_at: new Date(`${f.start}T09:00:00`).getTime(),
            next_at: new Date(`${f.start}T09:00:00`).getTime(), end_at: null, installments_total: f.total ? Number(f.total) : null, installments_done: 0,
            auto_post: false, active: true, remind_days_before: null }).then(() => setF({ ...f, name: '', amount: '', total: '' })))}>Add rule</Button></Row>
      </Stack></Panel>
    </PageGrid>
  )
}

function FavouritesSection() {
  const items = useTemplates().data ?? []; const accts = useAccountsRaw().data ?? []; const cats = useCategories().data ?? []
  const save = useSaveTemplate(); const del = useDeleteTemplate()
  const [name, setName] = useState(''); const [type, setType] = useState<TxType>('expense'); const [amount, setAmount] = useState(''); const [account, setAccount] = useState(''); const [category, setCategory] = useState('')
  return (
    <Stack>
      <Card>
        {items.length === 0 && <ListRow><Muted>Favourites are one-tap shapes for things you add often (chai, petrol, rent).</Muted></ListRow>}
        {items.map((t) => <ListRow key={t.id}><RowMain><Title>{t.name}</Title><Muted>{t.type}{t.category_id ? ` · ${cats.find((c) => c.id === t.category_id)?.name ?? ''}` : ''}</Muted></RowMain>
          {t.amount_paise != null && <Amount>{formatMoney(t.amount_paise)}</Amount>}<Button size="sm" variant="ghost" onClick={() => act(del.mutateAsync(t.id))}>Remove</Button></ListRow>)}
      </Card>
      <Card><Stack><Eyebrow>New favourite</Eyebrow>
        <Row><Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} /><Input type="number" min="0" placeholder="Amount ₹ (optional)" value={amount} onChange={(e) => setAmount(e.target.value)} /></Row>
        <Row><Select value={type} onChange={(v) => setType(v as TxType)} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />
          <Select value={account} onChange={(v) => setAccount(String(v))} placeholder="Account (optional)" options={[{ value: '', label: 'Ask each time' }, ...accts.map((a) => ({ value: a.id, label: a.name }))]} />
          <Select value={category} onChange={(v) => setCategory(String(v))} options={[{ value: '', label: 'No category' }, ...cats.filter((c) => c.kind === type).map((c) => ({ value: c.id, label: c.name }))]} />
          <Button disabled={!name.trim()} onClick={() => act(save.mutateAsync({ name: name.trim(), type, amount_paise: amount ? toPaise(Number(amount)) : null, account_id: account || null, to_account_id: null, category_id: category || null, note: null, tag_ids: null, sort_order: items.length }).then(() => { setName(''); setAmount('') }))}>Add</Button></Row>
      </Stack></Card>
    </Stack>
  )
}

function TagsSection() {
  const tags = useTags().data ?? []; const save = useSaveTag(); const del = useDeleteTag(); const [name, setName] = useState(''); const [budget, setBudget] = useState('')
  return (
    <Stack>
      <Card>
        {tags.length === 0 && <ListRow><Muted>Tags cut across categories (a trip, a wedding, “Work”).</Muted></ListRow>}
        {tags.map((t) => <ListRow key={t.id}><RowMain><Title>{t.name}</Title>{t.budget_paise != null && <Muted>Budget {formatMoney(t.budget_paise)}</Muted>}</RowMain>
          <Button size="sm" variant="ghost" onClick={() => act(save.mutateAsync({ ...t, archived: !t.archived }))}>{t.archived ? 'Unarchive' : 'Archive'}</Button>
          <Button size="sm" variant="ghost" onClick={() => act(del.mutateAsync(t.id))}>Remove</Button></ListRow>)}
        <ListRow><Input placeholder="Tag name" value={name} onChange={(e) => setName(e.target.value)} /><Input type="number" min="0" placeholder="Budget ₹ (optional)" value={budget} onChange={(e) => setBudget(e.target.value)} />
          <Button disabled={!name.trim()} onClick={() => act(save.mutateAsync({ name: name.trim(), icon: 'circle', color: 'slate', budget_paise: budget ? toPaise(Number(budget)) : null, start_at: null, end_at: null, archived: false }).then(() => { setName(''); setBudget('') }))}>Add</Button></ListRow>
      </Card>
    </Stack>
  )
}

function CategoriesSection() {
  const cats = useCategories().data ?? []; const save = useSaveCategory(); const seed = useSeedCategories()
  const [name, setName] = useState(''); const [kind, setKind] = useState<'expense' | 'income'>('expense'); const [parent, setParent] = useState('')
  const roots = cats.filter((c) => !c.parent_id)
  return (
    <Stack>
      {cats.length === 0 ? <EmptyState title="No categories yet" description="Load the same default tree the phone starts with." action={<Button loading={seed.isPending} onClick={() => act(seed.mutateAsync())}>Load default categories</Button>} /> : (
        <Card>{roots.map((r) => <div key={r.id}>
          <ListRow><RowMain><Title>{r.name}</Title><Muted>{r.kind}</Muted></RowMain>
            <Button size="sm" variant="ghost" onClick={() => act(save.mutateAsync({ ...r, hidden: !r.hidden }))}>{r.hidden ? 'Show' : 'Hide'}</Button></ListRow>
          {cats.filter((c) => c.parent_id === r.id).map((c) => <ListRow key={c.id} style={{ paddingLeft: 40 }}><RowMain><Title>{c.name}</Title></RowMain>
            <Button size="sm" variant="ghost" onClick={() => act(save.mutateAsync({ ...c, hidden: !c.hidden }))}>{c.hidden ? 'Show' : 'Hide'}</Button></ListRow>)}</div>)}
          <ListRow><Input placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} />
            <Select value={kind} onChange={(v) => setKind(v as 'expense' | 'income')} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />
            <Select value={parent} onChange={(v) => setParent(String(v))} options={[{ value: '', label: 'Top level' }, ...roots.filter((r) => r.kind === kind).map((r) => ({ value: r.id, label: `Under ${r.name}` }))]} />
            <Button disabled={!name.trim()} onClick={() => act(save.mutateAsync({ name: name.trim(), kind, parent_id: parent || null, icon: 'circle', color: 'slate', sort_order: cats.length, hidden: false }).then(() => setName('')))}>Add</Button></ListRow></Card>)}
    </Stack>
  )
}
