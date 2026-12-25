/**
 * Settings → Workspace. The same options as the phone's Settings › Workspace, stored in the shared
 * `settings.kv` key `workspace.config` (the phone picks them up when its cloud sync is on).
 */
import { useMemo } from 'react'
import { toast } from 'sonner'
import { LayoutGrid } from '@ct/shared/icons'
import { ModuleGrid, type ModuleSpec } from '@ct/shared/components/modules'
import { Select } from '@ledgr/ui'
import { useWorkspaceConfig } from '@ct/finance/paos/planner'
import { AREAS, AREA_LABEL, type Area } from '@ct/finance/paos/planner'
import { Field, Row } from '@ct/finance/paos/ui'
import { errorText } from '@ct/shared/lib/utils'

export function WorkspaceSettingsModules() {
  const { config, save } = useWorkspaceConfig()
  const set = (patch: Partial<typeof config>) => void save({ ...config, ...patch }).catch((e) => toast.error(errorText(e, 'Could not save')))

  const modules = useMemo<ModuleSpec[]>(() => {
    const toggles = [
      { key: 'goals' as const, title: 'Use Goals', meta: 'Outcomes with a target date. Off hides them from navigation and editors; nothing is deleted.' },
      { key: 'milestones' as const, title: 'Use Milestones', meta: 'Dated checkpoints on the way to a goal.' },
      { key: 'autoComplete' as const, title: 'Complete milestones automatically', meta: 'When all of a milestone’s tasks are done; unticking a task reopens it.' },
      { key: 'dueToday' as const, title: 'New tasks are due today', meta: 'Unless you pick another date.' },
    ]
    return [{
      kind: 'controls',
      span: 12,
      title: 'Workspace',
      subtitle: 'Shared with the phone',
      icon: LayoutGrid,
      rows: toggles.map((t) => ({ title: t.title, meta: t.meta, control: 'toggle' as const, on: config[t.key] })),
      onToggle: (i: number, next: boolean) => set({ [toggles[i].key]: next }),
    }]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config])

  return (
    <>
      <ModuleGrid modules={modules} />
      <Row style={{ marginTop: 16, maxWidth: 320 }}>
        <Field style={{ flex: 1 }}>Default area for new items
          <Select value={config.defaultArea ?? ''} onChange={(v) => set({ defaultArea: (String(v) || null) as Area | null })}
            options={[{ value: '', label: 'General' }, ...AREAS.map((a) => ({ value: a, label: AREA_LABEL[a] }))]} />
        </Field>
      </Row>
    </>
  )
}
