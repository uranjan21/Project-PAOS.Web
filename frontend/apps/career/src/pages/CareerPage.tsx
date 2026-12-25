import { PageContainer, PageContent } from '@ct/shared/components/layout/PageLayout'
import { useAreaSection } from '@ct/shared/hooks/useAreaSection'
import { CareerEarnings, CareerLearning, CareerOverview, CareerResume } from '@ct/finance/paos/careerPages'

/** Career: the phone's four screens (Overview, Resume, Earnings, Learning), synced through the `career` schema. */
export function CareerPage() {
  const section = useAreaSection('/app/career', 'overview')
  return (
    <PageContainer>
      <PageContent>
        {section === 'resume' ? <CareerResume />
          : section === 'earnings' ? <CareerEarnings />
          : section === 'learning' ? <CareerLearning />
          : <CareerOverview />}
      </PageContent>
    </PageContainer>
  )
}
