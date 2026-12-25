import { PageContainer, PageContent } from '@ct/shared/components/layout/PageLayout'
import { useAreaSection } from '@ct/shared/hooks/useAreaSection'
import { useNavigate } from 'react-router-dom'
import { useWorkspaceConfig } from '@ct/finance/paos/planner'
import { usePaosRealtime } from '@ct/finance/paos/realtime'
import { ArchivePage, GoalsPage, MilestonesPage, ProjectsPage, TasksPage, WorkspaceOverview } from '@ct/finance/paos/workspacePages'

/** Workspace (Overview, Tasks, Projects, Goals, Milestones, Archive), the same sections as the phone. */
export function WorkspacePage() {
  usePaosRealtime()
  const section = useAreaSection('/app/workspace', 'overview', {})
  const { config } = useWorkspaceConfig()
  const navigate = useNavigate()
  const go = (s: string) => navigate(s === 'overview' ? '/app/workspace' : `/app/workspace/${s}`)
  const body = (() => {
    switch (section) {
      case 'tasks': return <TasksPage />
      case 'projects': return <ProjectsPage go={go} />
      case 'goals': return config.goals ? <GoalsPage go={go} /> : <WorkspaceOverview go={go} />
      case 'milestones': return config.milestones ? <MilestonesPage /> : <WorkspaceOverview go={go} />
      case 'archive': return <ArchivePage />
      default: return <WorkspaceOverview go={go} />
    }
  })()
  return <PageContainer><PageContent>{body}</PageContent></PageContainer>
}
