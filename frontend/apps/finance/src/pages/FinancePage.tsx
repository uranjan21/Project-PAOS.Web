import { GroupsPage, PeoplePage } from '@ct/finance/paos/groupPages'
import { BillsPage, MorePage } from '@ct/finance/paos/more'
import { usePaosRealtime } from '@ct/finance/paos/realtime'
import { OverviewPage, TransactionsPage, AccountsPage, PlanPage, StatsPage } from '@ct/finance/paos/pages'
import { PageContainer, PageContent } from '@ct/shared/components/layout/PageLayout'
import { useAreaSection } from '@ct/shared/hooks/useAreaSection'

/** Finance: the phone's pages (Overview, Transactions, Stats, Accounts, Plan, People, Groups, More). */
const LEGACY_SECTIONS: Record<string, string> = {
  payables: 'bills',
  analytics: 'overview',
  rules: 'overview',
  budgets: 'plan',
}

export function FinancePage() {
  usePaosRealtime()
  const section = useAreaSection('/app/finance', 'overview', LEGACY_SECTIONS)

  const renderContent = () => {
    switch (section) {
      case 'transactions': return <TransactionsPage />
      case 'stats':        return <StatsPage />
      case 'accounts':     return <AccountsPage />
      case 'plan':         return <PlanPage show="budgets" />
      case 'goals':        return <PlanPage show="goals" />
      case 'bills':        return <BillsPage />
      case 'groups':       return <GroupsPage />
      case 'people':       return <PeoplePage />
      case 'more':         return <MorePage />
      default:             return <OverviewPage />
    }
  }

  return (
    <PageContainer>
      <PageContent>{renderContent()}</PageContent>
    </PageContainer>
  )
}
