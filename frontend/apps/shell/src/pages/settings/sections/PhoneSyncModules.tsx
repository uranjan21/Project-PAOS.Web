/**
 * Settings → Areas. Areas turned on, the display name and the theme are shared with the phone through
 * `settings.kv` (see `@ct/shared/lib/sharedSettings`).
 */
import { useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { LayoutGrid } from '@ct/shared/icons'
import { ModuleGrid, type ModuleSpec } from '@ct/shared/components/modules'
import { useUIStore } from '@ct/shared/stores/uiStore'
import { ALL_AREAS, loadShared, parseAreas, saveShared, type SharedArea } from '@ct/shared/lib/sharedSettings'
import { errorText } from '@ct/shared/lib/utils'

const LABEL: Record<SharedArea, [string, string]> = {
  money: ['Finance', 'Money, budgets, bills and goals'],
  health: ['Health & Body', 'Workouts, meals, habits and body metrics'],
  career: ['Career & Learnings', 'Roles, skills, resume and learning'],
  planner: ['Workspace', 'Goals, milestones, projects and tasks'],
}

export function PhoneSyncModules() {
  const qc = useQueryClient()
  const { theme, setTheme } = useUIStore()
  const shared = useQuery({ queryKey: ['shared-settings'], queryFn: loadShared })
  const areas = useMemo(() => parseAreas(shared.data?.['areas.enabled']), [shared.data])

  // The phone's theme choice applies here ('system' is this app's 'auto').
  const remoteTheme = shared.data?.theme === 'system' ? 'auto' : shared.data?.theme
  useEffect(() => {
    if ((remoteTheme === 'light' || remoteTheme === 'dark' || remoteTheme === 'auto') && remoteTheme !== theme) setTheme(remoteTheme)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteTheme])

  const save = useMutation({
    mutationFn: (next: SharedArea[]) => saveShared('areas.enabled', next),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shared-settings'] }),
    onError: (e) => toast.error(errorText(e, 'Could not save')),
  })

  const modules = useMemo<ModuleSpec[]>(() => [
    {
      kind: 'controls',
      span: 12,
      title: 'Areas',
      subtitle: 'Shared with the phone. An area that is off is hidden; its data stays. At least one stays on.',
      icon: LayoutGrid,
      rows: ALL_AREAS.map(a => ({ title: LABEL[a][0], meta: LABEL[a][1], control: 'toggle' as const, on: areas.includes(a) })),
      onToggle: (i: number, next: boolean) => {
        const area = ALL_AREAS[i]
        const out = next ? ALL_AREAS.filter(a => a === area || areas.includes(a)) : areas.filter(a => a !== area)
        if (out.length === 0) return toast.error('Keep at least one area on.')
        save.mutate(out as SharedArea[])
      },
    },
  ], [areas, save])

  return <ModuleGrid modules={modules} />
}
