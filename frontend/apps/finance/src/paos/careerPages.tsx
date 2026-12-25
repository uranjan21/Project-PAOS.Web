/** Career & Learnings (web), same screens and fields as the phone: Overview, Resume, Earnings, Learning. */
import { useState } from 'react'
import { toast } from 'sonner'
import styled from 'styled-components'
import { Award, BookOpen, Briefcase, Building2, BadgeCheck as CircleCheck, FolderKanban, GraduationCap, Sparkles, Trophy } from '@ct/shared/icons'
import { Play, Plus, RotateCcw } from 'lucide-react'
import { Button, Card, Chip, EmptyState, ErrorState, IconButton, Input, ProgressBar, SegmentedControl, Select, Sheet, SkeletonPage, Textarea } from '@ledgr/ui'
import { Field, Form, Muted, Panel, Row, Spacer } from './ui'
import { DataTable, LineChart, type Col } from './desk'
import { BodyCard, Flex, Grow, CardGrid, KpiStrip, KpiTile, Label, Line, ListCard, Main, Name, Note, Page, PageTitle, Pill, Section, SheetForm, Sub, TextAction, Thumb, ItemRow, ItemStack } from './phoneUi'
import { AreaTasks } from './areaTasks'
import { Ring } from './ui'
import { formatMoney, loadError } from './data'
/** Whole rupees, like the phone's `decimals="never"`. */
const inr = (paise: number) => formatMoney(Math.round(paise / 100) * 100)
const compactInr = (paise: number) => { const r = paise / 100; return r >= 10000000 ? `₹${+(r / 10000000).toFixed(1)}Cr` : r >= 100000 ? `₹${+(r / 100000).toFixed(1)}L` : r >= 1000 ? `₹${+(r / 1000).toFixed(0)}k` : `₹${Math.round(r)}` }
import {
  COMP_REASONS, EMPLOYMENT_TYPES, LEARNING_KINDS, LEARNING_STATUSES, LEVEL_LABEL, SKILL_CATEGORIES, label,
  useAchievements, useCareerActions, useCareerProjects, useCertifications, useCompensation, useEducation, useExperiences, useLearnings, useProfile, useSkills,
  type CareerTable, type Compensation, type Experience, type Learning,
} from './career'
import { computeEarnings, currentJob, dayLabel, durationLabel, groupByCompany, monthLabel, parseRupees, pctLabel, rangeLabel, rupeesText, yearsLabel, yearsOfExperience } from './careerLogic'
import { errorText } from '@ct/shared/lib/utils'

const run = async (p: Promise<unknown>) => { try { await p } catch (e) { toast.error(errorText(e)) } }
const todayYmd = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const ymNow = () => todayYmd().slice(0, 7)
const opts = (xs: readonly string[]) => xs.map((x) => ({ value: x, label: label(x) }))

function useAll() {
  const qs = { exp: useExperiences(), pay: useCompensation(), edu: useEducation(), skills: useSkills(), certs: useCertifications(), projects: useCareerProjects(), ach: useAchievements(), learn: useLearnings(), profile: useProfile() }
  const list = Object.values(qs)
  return {
    exp: qs.exp.data ?? [], pay: qs.pay.data ?? [], edu: qs.edu.data ?? [], skills: qs.skills.data ?? [], certs: qs.certs.data ?? [],
    projects: qs.projects.data ?? [], ach: qs.ach.data ?? [], learn: qs.learn.data ?? [], profile: (qs.profile.data ?? []).find((p) => p.id === 'me') ?? null,
    loading: list.some((x) => x.isLoading), error: loadError(list),
  }
}
const toJob = (e: Experience) => ({ id: e.id, company: e.company, role: e.role, startDate: e.start_date, endDate: e.end_date })
const toPay = (p: Compensation) => ({ id: p.id, experienceId: p.experience_id, effectiveDate: p.effective_date, reason: p.reason, fixedPaise: p.fixed_paise, variablePaise: p.variable_paise, stockPaise: p.stock_paise, oneTimePaise: p.one_time_paise, monthlyInHandPaise: p.monthly_in_hand_paise, createdAt: p.created_at })
const earn = (exp: Experience[], pay: Compensation[]) => computeEarnings(exp.map(toJob), pay.map(toPay), todayYmd())

// ── Generic edit sheet driven by a field list ───────────────────────────────────────────────────
type FieldKind = 'text' | 'textarea' | 'month' | 'date' | 'money' | 'number' | 'select'
interface FieldSpec { key: string; label: string; kind: FieldKind; options?: { value: string; label: string }[]; hint?: string; required?: boolean }
type Rec = Record<string, unknown> & { id?: string }

function EditSheet({ title, table, fields, rec, defaults, onDone, extraDelete }: { title: string; table: CareerTable; fields: FieldSpec[]; rec: Rec | null; defaults?: Rec; onDone: () => void; extraDelete?: string }) {
  const { save, remove } = useCareerActions()
  const init = (): Record<string, string> => Object.fromEntries(fields.map((f) => {
    const v = (rec ?? defaults ?? {})[f.key]
    return [f.key, f.kind === 'money' ? rupeesText(v as number | null) : v == null ? '' : String(v)]
  }))
  const [s, setS] = useState(init)
  const canSave = fields.every((f) => !f.required || s[f.key].trim())
  const submit = () => {
    const row: Rec = { ...(defaults ?? {}), ...(rec ?? {}) }
    for (const f of fields) {
      const raw = s[f.key].trim()
      if (f.kind === 'money') { const p = parseRupees(raw); if (Number.isNaN(p)) { toast.error(`${f.label}: can’t read that amount`); return } row[f.key] = p ?? (f.required || typeof (defaults ?? {})[f.key] === 'number' ? 0 : null) }
      else if (f.kind === 'number') row[f.key] = raw === '' ? null : Number(raw)
      else row[f.key] = raw === '' && !f.required && f.kind !== 'select' ? null : raw
    }
    return run(save(table, row).then(onDone))
  }
  return (
    <Form onSubmit={(e) => { e.preventDefault(); return submit() }}>
      {fields.map((f) => (
        <Field key={f.key}>{f.label}
          {f.kind === 'select' ? <Select value={s[f.key]} onChange={(v) => setS((x) => ({ ...x, [f.key]: String(v) }))} options={f.options ?? []} />
            : f.kind === 'textarea' ? <Textarea rows={4} value={s[f.key]} onChange={(e) => setS((x) => ({ ...x, [f.key]: e.target.value }))} />
              : <Input type={f.kind === 'month' ? 'month' : f.kind === 'date' ? 'date' : f.kind === 'number' ? 'number' : 'text'} value={s[f.key]} onChange={(e) => setS((x) => ({ ...x, [f.key]: e.target.value }))} placeholder={f.kind === 'money' ? 'e.g. 12.5L' : undefined} />}
          {f.hint && <Muted>{f.hint}</Muted>}
        </Field>
      ))}
      <Row>{rec?.id && <Button type="button" variant="ghost" onClick={() => run(remove(table, rec.id as string).then(onDone))}>{extraDelete ?? 'Delete'}</Button>}<Spacer /><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={!canSave}>Save</Button></Row>
    </Form>
  )
}

interface Kind { title: string; table: CareerTable; fields: FieldSpec[]; defaults?: Rec }
const expOptions = (exp: Experience[]) => [{ value: '', label: 'None' }, ...exp.map((e) => ({ value: e.id, label: `${e.role} · ${e.company}` }))]
const KINDS = (exp: Experience[]): Record<string, Kind> => ({
  role: { title: 'Role', table: 'experiences', defaults: { employment_type: 'full_time', sort_order: 0 }, fields: [
    { key: 'company', label: 'Company', kind: 'text', required: true }, { key: 'role', label: 'Role', kind: 'text', required: true },
    { key: 'employment_type', label: 'Type', kind: 'select', options: opts(EMPLOYMENT_TYPES) }, { key: 'location', label: 'Location', kind: 'text' },
    { key: 'start_date', label: 'Start', kind: 'month', required: true }, { key: 'end_date', label: 'End', kind: 'month', hint: 'Leave empty for Present (still here)' },
    { key: 'description', label: 'Description', kind: 'textarea' }, { key: 'highlights', label: 'Highlights', kind: 'textarea', hint: 'One per line' }, { key: 'skills', label: 'Skills', kind: 'text', hint: 'Comma-separated' }] },
  pay: { title: 'Pay record', table: 'compensation', defaults: { reason: 'hike', fixed_paise: 0, variable_paise: 0, stock_paise: 0, one_time_paise: 0, effective_date: todayYmd() }, fields: [
    { key: 'effective_date', label: 'Effective from', kind: 'date', required: true }, { key: 'reason', label: 'Reason', kind: 'select', options: opts(COMP_REASONS) },
    { key: 'fixed_paise', label: 'Fixed pay per year', kind: 'money' }, { key: 'variable_paise', label: 'Target variable per year', kind: 'money', hint: 'Not counted as earned' },
    { key: 'stock_paise', label: 'Stock/ESOP per year', kind: 'money' }, { key: 'monthly_in_hand_paise', label: 'Monthly take-home', kind: 'money', hint: 'Used for earnings; otherwise fixed ÷ 12' },
    { key: 'one_time_paise', label: 'One-time amount', kind: 'money', hint: 'Joining or retention bonus' },
    { key: 'experience_id', label: 'Role', kind: 'select', options: expOptions(exp), hint: 'Without a role, the job running on this date is used' }, { key: 'note', label: 'Note', kind: 'text' }] },
  education: { title: 'Education', table: 'education', defaults: { sort_order: 0 }, fields: [
    { key: 'institution', label: 'School', kind: 'text', required: true }, { key: 'degree', label: 'Degree', kind: 'text' }, { key: 'field', label: 'Field of study', kind: 'text' },
    { key: 'start_date', label: 'Start', kind: 'month' }, { key: 'end_date', label: 'End', kind: 'month' }, { key: 'grade', label: 'Grade', kind: 'text' }, { key: 'description', label: 'Notes', kind: 'textarea' }] },
  skill: { title: 'Skill', table: 'skills', defaults: { sort_order: 0 }, fields: [
    { key: 'name', label: 'Skill', kind: 'text', required: true }, { key: 'category', label: 'Category', kind: 'select', options: [{ value: '', label: 'None' }, ...SKILL_CATEGORIES.map((c) => ({ value: c, label: c }))] },
    { key: 'level', label: 'Level (1 beginner … 5 expert)', kind: 'number' }] },
  certification: { title: 'Certification', table: 'certifications', fields: [
    { key: 'name', label: 'Name', kind: 'text', required: true }, { key: 'issuer', label: 'Issued by', kind: 'text' }, { key: 'issue_date', label: 'Issued', kind: 'month' },
    { key: 'expiry_date', label: 'Expires', kind: 'month' }, { key: 'credential_id', label: 'Credential ID', kind: 'text' }, { key: 'url', label: 'Link', kind: 'text' }] },
  project: { title: 'Project', table: 'career_projects', defaults: { sort_order: 0 }, fields: [
    { key: 'name', label: 'Name', kind: 'text', required: true }, { key: 'experience_id', label: 'Done at', kind: 'select', options: expOptions(exp) }, { key: 'role', label: 'Your role', kind: 'text' },
    { key: 'start_date', label: 'Start', kind: 'month' }, { key: 'end_date', label: 'End', kind: 'month' }, { key: 'description', label: 'Description', kind: 'textarea' },
    { key: 'tech', label: 'Tech', kind: 'text', hint: 'Comma-separated' }, { key: 'url', label: 'Link', kind: 'text' }] },
  achievement: { title: 'Achievement or award', table: 'achievements', fields: [
    { key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'experience_id', label: 'At', kind: 'select', options: expOptions(exp) }, { key: 'date', label: 'When', kind: 'date' }, { key: 'description', label: 'Details', kind: 'textarea' }] },
  learning: { title: 'Learning item', table: 'learnings', defaults: { kind: 'course', status: 'planned', progress: 0 }, fields: [
    { key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'kind', label: 'Kind', kind: 'select', options: opts(LEARNING_KINDS) }, { key: 'provider', label: 'Provider or author', kind: 'text' },
    { key: 'status', label: 'Status', kind: 'select', options: opts(LEARNING_STATUSES) }, { key: 'progress', label: 'Progress %', kind: 'number' },
    { key: 'started_at', label: 'Started', kind: 'date' }, { key: 'finished_at', label: 'Finished', kind: 'date' }, { key: 'url', label: 'Link', kind: 'text' }, { key: 'note', label: 'Note', kind: 'text' }] },
  profile: { title: 'Headline & summary', table: 'career_profile', defaults: { id: 'me' }, fields: [{ key: 'headline', label: 'Headline', kind: 'text' }, { key: 'summary', label: 'Summary', kind: 'textarea' }] },
})

/** One sheet for any kind of record. `edit` = { kind, rec } (rec null = new). */
function useEditor(exp: Experience[]) {
  const [edit, setEdit] = useState<{ kind: string; rec: Rec | null; defaults?: Rec } | null>(null)
  const k = edit ? KINDS(exp)[edit.kind] : null
  const sheet = (
    <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit && k ? `${edit.rec ? 'Edit' : 'New'} ${k.title.toLowerCase()}` : ''}>
      {edit && k && <EditSheet key={edit.kind + (edit.rec?.id ?? 'new')} title={k.title} table={k.table} fields={k.fields} rec={edit.rec} defaults={{ ...k.defaults, ...edit.defaults }} onDone={() => setEdit(null)} extraDelete={`Delete ${k.title.toLowerCase()}`} />}
    </Sheet>
  )
  return { open: (kind: string, rec: Rec | null = null, defaults?: Rec) => setEdit({ kind, rec, defaults }), sheet }
}

const Gate = ({ d, children }: { d: ReturnType<typeof useAll>; children: React.ReactNode }) =>
  d.loading ? <SkeletonPage /> : d.error ? <ErrorState title="Couldn’t load Career" description={errorText(d.error)} /> : <>{children}</>

// ── Overview ────────────────────────────────────────────────────────────────────────────────────
const TlDot = styled.span<{ $now: boolean }>`width:10px;height:10px;margin-top:5px;border-radius:99px;flex-shrink:0;background:${({ theme, $now }) => ($now ? theme.color.primary : theme.color.sageText)};opacity:${({ $now }) => ($now ? 1 : 0.5)};`
const TlLine = styled.span`flex:1;width:2px;background:${({ theme }) => theme.color.sage};margin:2px 0;`
export function CareerOverview() {
  const d = useAll(); const ed = useEditor(d.exp)
  const learning = (useLearnings().data ?? []).filter((l) => l.status === 'in_progress').slice(0, 3)
  const e = earn(d.exp, d.pay); const now = currentJob(d.exp.map(toJob)); const today = todayYmd()
  const years = yearsOfExperience(d.exp.map(toJob), today)
  const groups = groupByCompany(d.exp.map(toJob))
  const ctc = e.current ? e.current.ctcPaise : null
  const role = now ?? d.exp.map(toJob)[0] ?? null
  const first = e.changes.find((c) => !c.future && c.ctcPaise > 0)
  return (
    <Gate d={d}>
      <Page>
        <PageTitle title="Career" subtitle="Role and growth" action={<Button onClick={() => ed.open('role')}><Plus size={14} /> Add role</Button>} />
        <KpiStrip>
          <KpiTile label={now ? 'Current role' : role ? 'Latest role' : 'Career'} value={role ? role.role : '—'} sub={role ? role.company : 'Add your first role'} />
          <KpiTile label="Current CTC" value={ctc !== null ? inr(ctc) : '—'} sub={ctc !== null ? 'per year' : undefined} onClick={() => ed.open('pay')} />
          <KpiTile label="Experience" value={yearsLabel(years)} sub={`${d.exp.length} role${d.exp.length === 1 ? '' : 's'} · ${groups.length} compan${groups.length === 1 ? 'y' : 'ies'}`} />
          <KpiTile label="Growth" value={e.growthMultiple !== null ? pctLabel(e.growthMultiple - 1) : '—'} tone={e.growthMultiple !== null ? 'pos' : undefined} sub={e.cagr !== null ? `About ${pctLabel(e.cagr).replace('+', '')} a year` : 'Needs two pay records'} />
        </KpiStrip>
        {e.growthMultiple !== null && first
          ? <Section title="Growth" subtitle="How your pay has moved" span={5}><Tip tag="Growth" foot={e.cagr !== null ? `About ${pctLabel(e.cagr).replace('+', '')} a year` : null}>{`${pctLabel(e.growthMultiple - 1)} on your CTC since your first pay in ${monthLabel(first.record.effectiveDate.slice(0, 7))}.`}</Tip></Section>
          : <Section span={5}><Note>Add at least two pay records to see how your pay has grown.</Note></Section>}
        <Section title="Timeline" subtitle="Roles by company" span={7}>
          {groups.length === 0 ? <BodyCard><Note>Your companies and roles show here, newest first.</Note><div><Button variant="secondary" onClick={() => ed.open('role')}>Add your first role</Button></div></BodyCard> : (
            <BodyCard style={{ gap: 0 }}>{groups.map((g, i) => (
              <div key={g.company} style={{ display: 'flex', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 12 }}><TlDot $now={!g.end} />{i < groups.length - 1 && <TlLine />}</div>
                <div style={{ flex: 1, minWidth: 0, paddingBottom: i < groups.length - 1 ? 16 : 0 }}><Name>{g.company}</Name><Sub>{rangeLabel(g.start, g.end)}{g.roles.length > 1 ? ` · ${g.roles.length} roles` : ''}</Sub></div>
                {!g.end && <Pill $tone="gold">Now</Pill>}
              </div>))}</BodyCard>)}
        </Section>
        <Section title="Learning now" span={5}>
          {learning.length === 0 ? <Note>Nothing in progress. Add something under Learning.</Note> : <ListCard>{learning.map((l) => <Line key={l.id}><Ring value={l.progress / 100} size={40} stroke={3}>{l.progress}%</Ring><Main><Name>{l.title}</Name><Sub>{[l.provider, label(l.kind)].filter(Boolean).join(' · ')}</Sub></Main></Line>)}</ListCard>}
        </Section>
        <AreaTasks area="career" span={7} />
        {ed.sheet}
      </Page>
    </Gate>
  )
}

/** Green insight card with a gold tag and one italic serif line (phone `TipCard`). */
const TipBox = styled(Card).attrs({ variant: 'hero' })`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[2]};`
const TipTag = styled.span`align-self:flex-start;display:inline-flex;gap:5px;align-items:center;padding:4px 9px;border-radius:99px;background:${({ theme }) => theme.color.primary};color:${({ theme }) => theme.color.primaryForeground};font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;`
const TipText = styled.div`font-family:${({ theme }) => theme.typography.fontFamily.accent};font-style:italic;font-size:${({ theme }) => theme.typography.fontSize.xl};line-height:1.45;color:${({ theme }) => theme.color.heroForeground};`
function Tip({ tag, children, foot }: { tag: string; children: React.ReactNode; foot?: string | null }) {
  return <TipBox size="md"><TipTag><Sparkles size={12} />{tag}</TipTag><TipText>{children}</TipText>{foot && <Sub><span style={{ color: 'inherit', opacity: 0.8 }}>{foot}</span></Sub>}</TipBox>
}

// ── Resume ──────────────────────────────────────────────────────────────────────────────────────
export function CareerResume() {
  const d = useAll(); const ed = useEditor(d.exp); const today = ymNow()
  const addMenu = [['role', 'Role'], ['education', 'Education'], ['skill', 'Skill'], ['certification', 'Certification'], ['project', 'Project'], ['achievement', 'Achievement or award'], ['pay', 'Add pay record']] as const
  const [adding, setAdding] = useState(false)
  const expName = (id: string | null) => d.exp.find((x) => x.id === id)?.company
  const bySkillCat = [...new Set(d.skills.map((s) => s.category ?? 'Other'))]
  const add = (kind: string, rec?: Rec | null) => ed.open(kind, rec ?? null)
  return (
    <Gate d={d}>
      <Page>
        <PageTitle title="Resume" subtitle="Your resume" action={<Button onClick={() => setAdding(true)}><Plus size={14} /> Add to resume</Button>} />
        <Section title="Profile" action={<TextAction onClick={() => ed.open('profile', d.profile as Rec | null)}>Edit</TextAction>}>
          <BodyCard style={{ gap: 4 }}><Name>{d.profile?.headline || 'No headline yet'}</Name><Note>{d.profile?.summary || 'Add a short summary about you.'}</Note></BodyCard>
        </Section>
        <Section title="Experience" span={7} action={<TextAction onClick={() => ed.open('role')}>Add</TextAction>}>
          {d.exp.length === 0 ? <Note>No roles yet.</Note> : <ItemStack>{groupByCompany(d.exp.map(toJob)).map((g) => (
            <BodyCard key={g.company}><Label>{g.company}</Label>
              {g.roles.map((r) => { const x = d.exp.find((e) => e.id === r.id)!; return (
                <Flex key={r.id} $gap={3} style={{ alignItems: 'flex-start' }}>
                  <Thumb><Briefcase /></Thumb>
                  <Main><Name>{x.role}</Name><Sub>{label(x.employment_type)} · {rangeLabel(x.start_date, x.end_date)} · {durationLabel(x.start_date, x.end_date, today)}{!x.end_date ? ' · Now' : ''}</Sub>
                    {x.highlights && x.highlights.split('\n').filter(Boolean).map((h, i) => <Sub key={i}>• {h}</Sub>)}{x.skills && <Sub>{x.skills}</Sub>}</Main>
                  <Button size="sm" variant="secondary" onClick={() => ed.open('pay', null, { experience_id: x.id })}>Add pay record</Button><Button size="sm" variant="ghost" onClick={() => ed.open('role', x as unknown as Rec)}>Edit</Button>
                </Flex>) })}
            </BodyCard>))}</ItemStack>}
        </Section>
        <Block2 title="Education" kind="education" empty={d.edu.length === 0} onAdd={() => add('education')}>{d.edu.map((x) => <Item key={x.id} icon={<GraduationCap />} title={x.institution} sub={[x.degree, x.field, x.start_date && rangeLabel(x.start_date, x.end_date), x.grade].filter(Boolean).join(' · ')} onClick={() => add('education', x as unknown as Rec)} />)}</Block2>
        <Block2 span={7} title="Skills" kind="skill" empty={d.skills.length === 0} onAdd={() => add('skill')}>{bySkillCat.map((c) => <BodyCard key={c}><Label>{c}</Label><Flex $gap={2} $wrap>{d.skills.filter((s) => (s.category ?? 'Other') === c).map((s) => <Chip key={s.id} label={`${s.name}${s.level ? ` · ${LEVEL_LABEL[s.level]}` : ''}`} onClick={() => add('skill', s as unknown as Rec)} />)}</Flex></BodyCard>)}</Block2>
        <Block2 title="Certifications" kind="certification" empty={d.certs.length === 0} onAdd={() => add('certification')}>{d.certs.map((x) => <Item key={x.id} icon={<Award />} title={x.name} sub={[x.issuer, x.issue_date && monthLabel(x.issue_date)].filter(Boolean).join(' · ')} onClick={() => add('certification', x as unknown as Rec)} />)}</Block2>
        <Block2 span={7} title="Projects" kind="project" empty={d.projects.length === 0} onAdd={() => add('project')}>{d.projects.map((x) => <Item key={x.id} icon={<FolderKanban />} title={x.name} sub={[expName(x.experience_id) ?? 'Personal', x.role, x.tech].filter(Boolean).join(' · ')} onClick={() => add('project', x as unknown as Rec)} />)}</Block2>
        <Block2 title="Achievements & awards" kind="achievement" empty={d.ach.length === 0} onAdd={() => add('achievement')}>{d.ach.map((x) => <Item key={x.id} icon={<Trophy />} title={x.title} sub={[expName(x.experience_id) ?? 'Personal', x.date].filter(Boolean).join(' · ')} onClick={() => add('achievement', x as unknown as Rec)} />)}</Block2>
        <Sheet open={adding} onOpenChange={setAdding} title="Add to resume"><SheetForm as="div">{addMenu.map(([k, l]) => <Button key={k} variant="secondary" onClick={() => { setAdding(false); ed.open(k) }}>{l}</Button>)}</SheetForm></Sheet>
        {ed.sheet}
      </Page>
    </Gate>
  )
}
function Block2({ title, empty, children, onAdd, span = 5 }: { title: string; kind: string; empty: boolean; children: React.ReactNode; onAdd: () => void; span?: number }) {
  return <Section title={title} span={span} action={<TextAction onClick={onAdd}>Add</TextAction>}>{empty ? <Note>Nothing here yet.</Note> : <ItemStack>{children}</ItemStack>}</Section>
}
function Item({ title, sub, icon, onClick }: { title: string; sub: string; icon: React.ReactNode; onClick: () => void }) {
  return <ItemRow $click tabIndex={0} onClick={onClick} onKeyDown={(e) => e.key === 'Enter' && onClick()}><Thumb>{icon}</Thumb><Main><Name>{title}</Name>{sub && <Sub>{sub}</Sub>}</Main></ItemRow>
}

// ── Earnings ────────────────────────────────────────────────────────────────────────────────────
export function CareerEarnings() {
  const d = useAll(); const ed = useEditor(d.exp); const [thisOrg, setThisOrg] = useState(false)
  const e = earn(d.exp, d.pay); const none = d.pay.length === 0
  const total = thisOrg && e.thisOrg ? e.thisOrg.earned.totalPaise : e.earned.totalPaise
  const earned = thisOrg && e.thisOrg ? e.thisOrg.earned : e.earned
  const basis = earned.takeHomePaise > 0 && earned.fixedBasisPaise > 0 ? `${inr(earned.takeHomePaise)} from take-home · ${inr(earned.fixedBasisPaise)} estimated as fixed ÷ 12` : earned.fixedBasisPaise > 0 ? 'Estimated as fixed pay ÷ 12 (add take-home for exact figures)' : earned.takeHomePaise > 0 ? 'From your monthly take-home' : null
  return (
    <Gate d={d}>
      <Page>
        <PageTitle title="Earnings" subtitle="Pay history" action={<Flex $gap={2}>{e.thisOrg && <Button variant="secondary" onClick={() => setThisOrg((v) => !v)}>{thisOrg ? 'All companies' : 'This org'}</Button>}<Button onClick={() => ed.open('pay')}><Plus size={14} /> Add pay record</Button></Flex>} />
        <KpiStrip>
          <KpiTile label={thisOrg ? 'Earned at this company' : e.firstDate ? `Earned since ${monthLabel(e.firstDate.slice(0, 7))}` : 'Earned to date'} value={inr(total)} sub={basis ?? (none ? 'Add a pay record' : undefined)} onClick={none ? () => ed.open('pay') : undefined} />
          <KpiTile label="Current CTC" value={e.current ? inr(e.current.ctcPaise) : '–'} sub="per year" />
          <KpiTile label="Pay changes" value={String(Math.max(e.changes.length - 1, 0))} sub="hikes and switches" />
          <KpiTile label="Growth" value={e.growthMultiple !== null ? pctLabel(e.growthMultiple - 1) : '–'} tone={e.growthMultiple !== null ? 'pos' : undefined} sub={e.cagr !== null ? `${pctLabel(e.cagr).replace('+', '')} a year` : undefined} />
        </KpiStrip>
        <Panel span={e.byCompany.length > 1 ? 7 : 12} title="CTC over time" subtitle={e.current ? `${inr(e.current.ctcPaise)} now${e.cagr !== null ? ` · ${pctLabel(e.cagr).replace('+', '')} a year` : ''}` : undefined}>
          {none ? <Note>Your CTC over the years shows here once you add pay records.</Note> : (() => {
            const pts = e.changes.filter((c) => !c.future).map((c) => ({ x: new Date(c.record.effectiveDate.length === 7 ? `${c.record.effectiveDate}-01` : c.record.effectiveDate).getTime(), label: dayLabel(c.record.effectiveDate), y: c.ctcPaise }))
            const last = pts[pts.length - 1]
            return <LineChart height={240} step zeroBase points={last && last.x < Date.now() ? [...pts, { x: Date.now(), label: 'Today', y: last.y }] : pts} format={(v) => compactInr(v)} full={(v) => inr(v)} />
          })()}
        </Panel>
        {e.byCompany.length > 1 && <Panel span={5} title="By company" subtitle="Earned at each employer"><ListCard>{[...e.byCompany].reverse().map((c) => <Line key={c.company}><Thumb style={c.current ? { background: 'transparent' } : undefined}><Building2 /></Thumb><Main><Flex $gap={2}><Name>{c.company}</Name>{c.current && <Pill $tone="gold">This org</Pill>}</Flex><Sub>Since {dayLabel(c.since)}{c.hikes ? ` · ${c.hikes} hike${c.hikes > 1 ? 's' : ''}` : ''}</Sub></Main><strong style={{ fontVariantNumeric: 'tabular-nums' }}>{inr(c.earned.totalPaise)}</strong></Line>)}</ListCard></Panel>}
        <Panel span={12} flush title="Pay changes" subtitle="Every joining offer and hike, newest first">
          <DataTable ariaLabel="Pay changes" rows={[...e.changes].reverse()} id={(c) => c.record.id} minWidth={560} onOpen={(c) => ed.open('pay', d.pay.find((p) => p.id === c.record.id) as unknown as Rec)}
            empty={<div style={{ padding: 16 }}><EmptyState title="No pay records yet" description="Add a joining offer or a hike to see your history." action={<Button onClick={() => ed.open('pay')}>Add pay record</Button>} /></div>}
            cols={[
              { key: 'date', header: 'Effective', width: '130px', sort: (a, b) => a.record.effectiveDate.localeCompare(b.record.effectiveDate), render: (c) => <>{dayLabel(c.record.effectiveDate)}{c.future ? ' · upcoming' : ''}</> },
              { key: 'co', header: 'Company', grow: true, render: (c) => c.company ?? 'Other' },
              { key: 'reason', header: 'Reason', hideBelow: 560, render: (c) => label(c.record.reason) },
              { key: 'chg', header: 'Change', align: 'right', sort: (a, b) => (a.changePct ?? -1) - (b.changePct ?? -1), render: (c) => c.changePct !== null ? <strong style={{ color: c.changePct >= 0 ? 'var(--success)' : 'var(--destructive)' }}>{pctLabel(c.changePct)}</strong> : '—' },
              { key: 'ctc', header: 'CTC / year', align: 'right', sort: (a, b) => a.ctcPaise - b.ctcPaise, render: (c) => <strong>{inr(c.ctcPaise)}</strong> },
            ] as Col<(typeof e.changes)[number]>[]} />
        </Panel>
        {ed.sheet}
      </Page>
    </Gate>
  )
}

// ── Learning ────────────────────────────────────────────────────────────────────────────────────
const KIND_ICON: Record<string, React.ReactNode> = { course: <GraduationCap />, book: <BookOpen />, certification: <Award /> }
export function CareerLearning() {
  const d = useAll(); const ed = useEditor(d.exp); const { save } = useCareerActions(); const [picked, setPicked] = useState<Learning['status'] | null>(null)
  const move = (l: Learning, status: Learning['status']) => run(save('learnings', { ...l, status, progress: status === 'done' ? 100 : l.progress, finished_at: status === 'done' ? todayYmd() : null, started_at: status === 'in_progress' && !l.started_at ? todayYmd() : l.started_at }))
  const by = (s: Learning['status']) => d.learn.filter((l) => l.status === s)
  const counts = { in_progress: by('in_progress').length, planned: by('planned').length, done: by('done').length }
  const status: Learning['status'] = picked ?? (counts.in_progress || !counts.planned ? 'in_progress' : 'planned')
  const list = by(status); if (status === 'done') list.sort((a, b) => (b.finished_at ?? '').localeCompare(a.finished_at ?? ''))
  const lbl = (v: Learning['status'], n: string) => (counts[v] ? `${n} · ${counts[v]}` : n)
  const empty: Record<Learning['status'], [string, string]> = { in_progress: ['Nothing in progress', 'Courses, books and certifications you’re working on show here with their progress.'], planned: ['Nothing planned', 'Keep a list of what you want to learn next.'], done: ['Nothing finished yet', 'Mark something done and it moves here.'] }
  return (
    <Gate d={d}>
      <Page>
        <PageTitle title="Learning" subtitle="Courses and certificates" action={<Button onClick={() => ed.open('learning', null, { status })}><Plus size={14} /> Add learning</Button>} />
        <KpiStrip>
          <KpiTile label="In progress" value={String(counts.in_progress)} onClick={() => setPicked('in_progress')} />
          <KpiTile label="Planned" value={String(counts.planned)} onClick={() => setPicked('planned')} />
          <KpiTile label="Done" value={String(counts.done)} onClick={() => setPicked('done')} />
        </KpiStrip>
        <SegmentedControl value={status} onChange={(v) => setPicked(v as Learning['status'])} options={[{ value: 'in_progress', label: lbl('in_progress', 'In progress') }, { value: 'planned', label: lbl('planned', 'Planned') }, { value: 'done', label: lbl('done', 'Done') }]} />
        {list.length === 0 ? <EmptyState icon={<GraduationCap />} title={empty[status][0]} description={empty[status][1]} action={<Button onClick={() => ed.open('learning', null, { status })}>Add something</Button>} /> : (
          <CardGrid $min={340}>{list.map((l) => <ItemRow key={l.id} $click tabIndex={0} onClick={() => ed.open('learning', l as unknown as Rec)} onKeyDown={(e) => e.key === 'Enter' && ed.open('learning', l as unknown as Rec)}>
            <Thumb>{KIND_ICON[l.kind] ?? <BookOpen />}</Thumb>
            <Main><Name>{l.title}</Name><Sub>{[l.provider, label(l.kind), l.status === 'done' && l.finished_at ? `Finished ${dayLabel(l.finished_at)}` : null].filter(Boolean).join(' · ')}</Sub>
              {l.status === 'in_progress' && <Flex $gap={2} style={{ marginTop: 4 }}><Grow><ProgressBar value={l.progress / 100} aria-label="Progress" /></Grow><Sub>{l.progress}%</Sub></Flex>}</Main>
            {l.status === 'planned' && <IconButton aria-label={`Start ${l.title}`} onClick={(e) => { e.stopPropagation(); void move(l, 'in_progress') }}><Play size={16} /></IconButton>}
            {l.status === 'in_progress' && <IconButton aria-label={`Mark ${l.title} done`} onClick={(e) => { e.stopPropagation(); void move(l, 'done') }}><CircleCheck size={18} /></IconButton>}
            {l.status === 'done' && <IconButton aria-label="Move back to planned" onClick={(e) => { e.stopPropagation(); void move(l, 'planned') }}><RotateCcw size={15} /></IconButton>}
          </ItemRow>)}</CardGrid>)}
        {ed.sheet}
      </Page>
    </Gate>
  )
}
