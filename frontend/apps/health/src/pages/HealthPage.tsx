import { useNavigate } from 'react-router-dom'
import { PageContainer, PageContent } from '@ct/shared/components/layout/PageLayout'
import { useAreaSection } from '@ct/shared/hooks/useAreaSection'
import { BodyPage, DietPage, ExercisesPage, FoodsPage, HabitsPage, HealthOverview, WorkoutsPage } from '@ct/finance/paos/healthPages'

/** Health: the phone's sections (Overview, Workouts, Diet, Habits, Body, Exercises, Foods). */
export function HealthPage() {
  const section = useAreaSection('/app/health', 'overview', { '1': 'overview', water: 'overview', history: 'overview', nutrition: 'diet' })
  const navigate = useNavigate()
  const body = (() => {
    switch (section) {
      case 'workouts': return <WorkoutsPage />
      case 'diet': return <DietPage />
      case 'habits': return <HabitsPage />
      case 'body': return <BodyPage />
      case 'exercises': return <ExercisesPage />
      case 'foods': return <FoodsPage />
      default: return <HealthOverview go={(s) => navigate(`/app/health/${s}`)} />
    }
  })()
  return <PageContainer><PageContent>{body}</PageContent></PageContainer>
}
