/** An area's shared Workspace tasks, with quick add (phone `AreaTasks`). Hidden when Workspace is off. */
import { useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@ledgr/ui'
import { useEnabledAreas } from '@ct/shared/hooks/useEnabledAreas'
import { useToday } from '@ct/shared/hooks/useToday'
import { byDue, dueLabel, isOverdue, usePlannerActions, useTasks, type Area } from './planner'
import { Check, Form } from './ui'
import { ListCard, Line, Main, Note, Section, Strong, Sub } from './phoneUi'
import { errorText } from '@ct/shared/lib/utils'

export function AreaTasks({ area, span = 12 }: { area: Area; span?: number }) {
  const on = useEnabledAreas().includes('planner')
  const today = useToday()
  const tasks = (useTasks().data ?? []).filter((t) => t.area === area && !t.parent_id && !t.done_at).sort(byDue).slice(0, 6)
  const { saveTask, setDone } = usePlannerActions()
  const [title, setTitle] = useState('')
  if (!on) return null
  const run = (p: Promise<unknown>) => p.catch((e) => toast.error(errorText(e)))
  return (
    <Section title="Workspace" subtitle="Tasks for this area" span={span}>
      <Form style={{ padding: 0 }} onSubmit={(e) => { e.preventDefault(); if (title.trim()) return run(saveTask({ title: title.trim(), area }).then(() => setTitle(''))) }}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task and press Enter" aria-label="New task" />
      </Form>
      {tasks.length === 0 ? <Note>No open tasks here.</Note> : (
        <ListCard>{tasks.map((t) => (
          <Line key={t.id}>
            <Check checked={false} aria-label={`Mark ${t.title} done`} onChange={() => run(setDone({ task: t, doneNow: true }))} />
            <Main>
              <Strong>{t.title}</Strong>
              {t.due_date && <Sub>{isOverdue(t, today) ? `${dueLabel(t, today)} · overdue` : dueLabel(t, today)}</Sub>}
            </Main>
          </Line>
        ))}</ListCard>
      )}
    </Section>
  )
}
