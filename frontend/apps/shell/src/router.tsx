import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { RouteErrorBoundary, RouteErrorElement } from '@/components/RouteErrorBoundary'
import { PageTransition } from '@/components/PageTransition'
import styled from 'styled-components'
import { Scene } from '@ledgr/ui'
import { PAGE_MAX_WIDTH } from '@ct/shared/theme/layout'
import { PageContainer, PageContent } from '@ct/shared/components/layout/PageLayout'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { supabase } from '@ct/shared/lib/supabase'
import { identify } from '@ct/shared/lib/analytics'

// Lazy-load all pages for code splitting
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const LoginPage = lazy(() => import('@/pages/LoginPage').then(m => ({ default: m.LoginPage })))
const PaosHomePage = lazy(() => import('@/pages/PaosHomePage').then(m => ({ default: m.PaosHomePage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then(m => ({ default: m.SettingsPage })))
const GoogleAuthCallbackPage = lazy(() => import('@/pages/GoogleAuthCallbackPage').then(m => ({ default: m.GoogleAuthCallbackPage })))
const FinancePage = lazy(() => import('@ct/finance/pages/FinancePage').then(m => ({ default: m.FinancePage })))
const WorkspacePage = lazy(() => import('@ct/finance/pages/WorkspacePage').then(m => ({ default: m.WorkspacePage })))
const HealthPage = lazy(() => import('@ct/health/pages/HealthPage').then(m => ({ default: m.HealthPage })))
const CareerPage = lazy(() => import('@ct/career/pages/CareerPage').then(m => ({ default: m.CareerPage })))


const LandingPage = lazy(() => import('@/pages/LandingPage').then(m => ({ default: m.LandingPage })))
const VerifyEmailPage = lazy(() => import('@/pages/VerifyEmailPage').then(m => ({ default: m.VerifyEmailPage })))
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })))

// Legal Pages
const LegalLayout = lazy(() => import('@/pages/legal/LegalLayout').then(m => ({ default: m.LegalLayout })))
const PrivacyPolicyPage = lazy(() => import('@/pages/legal/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })))
const TermsOfServicePage = lazy(() => import('@/pages/legal/TermsOfServicePage').then(m => ({ default: m.TermsOfServicePage })))
const SupportPage = lazy(() => import('@/pages/legal/SupportPage').then(m => ({ default: m.SupportPage })))

/*
 * Route-level fallback, shown while a lazy page chunk is in flight.
 *
 * This was a centred spinner + "Loading PAOS…". A spinner is the
 * right shape when you cannot know what is coming; here we do know — every
 * destination behind it is a KPI strip over a module grid. So it draws that,
 * and the real page replaces it without the layout moving. The label stays as
 * a screen-reader announcement only: the skeleton already says "content", and
 * repeating it in visible text is noise.
 */
const PageLoaderRoot = styled.div`
  padding: ${({ theme }) => `${theme.spacing[6]} ${theme.spacing[6]} ${theme.spacing[8]}`};
  width: 100%;
  max-width: ${PAGE_MAX_WIDTH};
  margin: 0 auto;

  @media ${({ theme }) => theme.media.belowMd} {
    padding: ${({ theme }) => `${theme.spacing[4]} ${theme.spacing[3]} ${theme.spacing[6]}`};
  }
`

function PageLoader() {
  return (
    <PageLoaderRoot role="status" aria-busy="true" aria-label="Loading PAOS">
      <Scene kind="opening" height={160} />
    </PageLoaderRoot>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const location = useLocation()

  useEffect(() => {
    if (!isAuthenticated) return
    void supabase.auth.getUser().then(({ data }) => { if (data.user) identify(data.user.id) })
  }, [isAuthenticated])

  /* Carry the requested path so LoginPage can return the user to it. Without
     this every bounced deep link landed on /app after signing in. */
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    )
  }
  return <>{children}</>
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <PageTransition>{children}</PageTransition>
      </Suspense>
    </RouteErrorBoundary>
  )
}

export const router = createBrowserRouter([
  { path: '/', element: <Page><LandingPage /></Page>, errorElement: <RouteErrorElement /> },
  { path: '/login', element: <Page><LoginPage /></Page>, errorElement: <RouteErrorElement /> },

  { path: '/signup', element: <Page><LoginPage initialMode="signup" /></Page>, errorElement: <RouteErrorElement /> },
  { path: '/verify-email', element: <Page><VerifyEmailPage /></Page>, errorElement: <RouteErrorElement /> },
  { path: '/forgot-password', element: <Page><ForgotPasswordPage /></Page>, errorElement: <RouteErrorElement /> },
  { path: '/reset-password', element: <Page><ResetPasswordPage /></Page>, errorElement: <RouteErrorElement /> },
  { path: '/auth/google/callback', element: <Page><GoogleAuthCallbackPage /></Page>, errorElement: <RouteErrorElement /> },
  {
    element: <Page><LegalLayout /></Page>,
    errorElement: <RouteErrorElement />,
    children: [
      { path: '/privacy-policy', element: <PrivacyPolicyPage /> },
      { path: '/terms-of-service', element: <TermsOfServicePage /> },
      { path: '/support', element: <SupportPage /> },
    ]
  },
  {
    path: '/app',
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    errorElement: <RouteErrorElement />,
    children: [
      { index: true, element: <Page><PageContainer><PageContent><PaosHomePage /></PageContent></PageContainer></Page> },

      /* The phone's four areas. Each takes an optional `:section` segment resolved by `useAreaSection`. */
      { path: 'finance', element: <Page><FinancePage /></Page> },
      { path: 'finance/:section', element: <Page><FinancePage /></Page> },
      { path: 'health', element: <Page><HealthPage /></Page> },
      { path: 'health/:section', element: <Page><HealthPage /></Page> },
      { path: 'career', element: <Page><CareerPage /></Page> },
      { path: 'career/:section', element: <Page><CareerPage /></Page> },
      { path: 'workspace', element: <Page><WorkspacePage /></Page> },
      { path: 'workspace/:section', element: <Page><WorkspacePage /></Page> },

      { path: 'settings', element: <Page><SettingsPage /></Page> },
      { path: 'settings/:section', element: <Page><SettingsPage /></Page> },

      /*
       * Redirects for URLs that no longer exist (web-only features removed 2026-12-21). Each lands on the
       * nearest page the phone also has.
       */
      /* "Planner" was renamed Workspace (2026-12-21); Areas and Resources pages were dropped. */
      { path: 'planner', element: <Navigate to="/app/workspace" replace /> },
      { path: 'planner/tasks', element: <Navigate to="/app/workspace/tasks" replace /> },
      { path: 'planner/projects', element: <Navigate to="/app/workspace/projects" replace /> },
      { path: 'planner/archive', element: <Navigate to="/app/workspace/archive" replace /> },
      { path: 'planner/*', element: <Navigate to="/app/workspace" replace /> },
      { path: 'projects', element: <Navigate to="/app/workspace/projects" replace /> },
      { path: 'tasks', element: <Navigate to="/app/workspace/tasks" replace /> },
      { path: 'goals', element: <Navigate to="/app/finance/goals" replace /> },
      { path: 'sprints', element: <Navigate to="/app/workspace" replace /> },
      { path: 'plan', element: <Navigate to="/app" replace /> },
      { path: 'week', element: <Navigate to="/app" replace /> },
      { path: 'review', element: <Navigate to="/app" replace /> },
      { path: 'chat', element: <Navigate to="/app" replace /> },
      { path: 'agents', element: <Navigate to="/app" replace /> },
      { path: 'guide', element: <Navigate to="/app" replace /> },
      { path: 'admin', element: <Navigate to="/app" replace /> },
      { path: 'design', element: <Navigate to="/app" replace /> },
      { path: 'design/*', element: <Navigate to="/app" replace /> },
      { path: 'finance/investments', element: <Navigate to="/app/finance/accounts" replace /> },
      { path: 'finance/inbox', element: <Navigate to="/app/finance" replace /> },
      { path: 'finance/setup', element: <Navigate to="/app/finance/more" replace /> },
      { path: 'finance/settings', element: <Navigate to="/app/finance/more" replace /> },
      { path: 'finance/loans', element: <Navigate to="/app/finance/accounts" replace /> },
      { path: 'health/sleep', element: <Navigate to="/app/health" replace /> },
      { path: 'health/targets', element: <Navigate to="/app/health" replace /> },
      { path: 'health/settings', element: <Navigate to="/app/health" replace /> },
      { path: 'career/journal', element: <Navigate to="/app/career" replace /> },
      { path: 'career/skills', element: <Navigate to="/app/career/resume" replace /> },
      { path: 'career/learning-resources', element: <Navigate to="/app/career/learning" replace /> },
      { path: 'career/work-log', element: <Navigate to="/app/career/resume" replace /> },
      { path: 'career/opportunities', element: <Navigate to="/app/career" replace /> },
      { path: 'career/settings', element: <Navigate to="/app/career" replace /> },
      { path: 'areas', element: <Navigate to="/app/workspace" replace /> },
      { path: 'areas/finance', element: <Navigate to="/app/finance" replace /> },
      { path: 'areas/health', element: <Navigate to="/app/health" replace /> },
      { path: 'areas/career', element: <Navigate to="/app/career" replace /> },
    ],
  },
  { path: '*', element: <Page><NotFoundPage /></Page>, errorElement: <RouteErrorElement /> },
], {
  future: {
    v7_relativeSplatPath: true,
  },
})
