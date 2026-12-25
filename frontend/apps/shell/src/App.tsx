import { RouterProvider } from 'react-router-dom'
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'
import { toast, Toaster } from 'sonner'
import { router } from './router'
import { ThemeProvider } from './components/ThemeProvider'
import { failsPage, failsRefresh } from './lib/failsPage'

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // One id: ten failed refreshes show one message.
    onError: (error, query) => { if (failsRefresh(error, query)) toast.error('Couldn’t refresh. What you see may be out of date.', { id: 'stale' }) },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      throwOnError: failsPage,
    },
  },
})

import styled from 'styled-components'
import { CircleCheck } from 'lucide-react'
import { PageHeaderProvider, pulse } from '@ledgr/ui'

/** A saved toast confirms with one pulse. */
const ToastTick = styled.span`display:inline-flex;border-radius:50%;color:${({ theme }) => theme.color.success};${pulse}`

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <PageHeaderProvider>
          {/*
            reducedMotion="user" makes EVERY framer-motion component in the tree
            honour prefers-reduced-motion, not just the ones written against the
            useMotion() hook. The 2026-07-21 audit found ~100 motion call sites
            ignoring the preference: the global CSS rule in GlobalStyles zeroes
            animation- and transition-duration, but framer-motion drives values
            in JS and is untouched by it. Wrapping here fixes all of them at
            once rather than requiring every call site to remember.

            useMotion() is still the right way to write NEW animation — it also
            collapses stagger delays and returns still variants — but this is
            the backstop for everything else, including third-party motion.
          */}
          <MotionConfig reducedMotion="user">
            <RouterProvider router={router} future={{ v7_startTransition: true }} />
          </MotionConfig>
          <Toaster
            position="bottom-right"
            icons={{ success: <ToastTick data-pulse><CircleCheck size={18} aria-hidden /></ToastTick> }}
            toastOptions={{
              style: {
                background: 'var(--color-card, #ffffff)',
                color: 'var(--color-cardForeground, #0f172a)',
                border: 'none',
                borderRadius: '10px',
                boxShadow: '0 4px 12px rgba(45, 49, 58, 0.08), 0 2px 4px rgba(45, 49, 58, 0.04)',
                fontSize: '14px',
              },
              classNames: {
                description: 'toast-description',
                actionButton: 'toast-action',
              },
            }}
          />
        </PageHeaderProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
