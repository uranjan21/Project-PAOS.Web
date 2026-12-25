import type { Query } from '@tanstack/react-query'

/** Status of a rejected axios request, without importing axios here. */
function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status
}

/**
 * The failure floor (F1, 2026-08-16). Call sites destructure with a
 * default — `const { data: goals = [] }` — so a failed request used to
 * render the EMPTY state: the user read "your data is gone" rather than
 * "the request failed". On an app holding finance and health records
 * that is the worst possible lie to tell.
 *
 * So a server/transport failure is thrown to the route's
 * RouteErrorBoundary instead of being silently swallowed. This is a
 * FLOOR, not the treatment: a surface that handles its own error opts
 * out with `meta: { inlineError: true }` and renders `<ErrorState
 * onRetry={refetch}>` in place, which is strictly better because it
 * stays recoverable without losing the rest of the page.
 *
 * 4xx are never thrown — 401 is already handled by the axios
 * interceptor (refresh, then redirect), 428 drives the "add your API
 * key" prompt on AI surfaces, and 403/404 are legitimate
 * "not yours / not there" answers that a surface may correctly render
 * as empty.
 *
 * A refresh that fails is never thrown: the rows already on screen (and anything being typed) stay.
 */
export function failsPage(error: Error, query: Pick<Query, 'meta' | 'state'>): boolean {
  return query.meta?.inlineError !== true && query.state.data === undefined && isOutage(error)
}

/** A refresh failed while the page still shows what it loaded before: worth saying, since it may be out of date. */
export function failsRefresh(error: unknown, query: { meta?: Query['meta']; state: { data: unknown } }): boolean {
  return query.meta?.inlineError !== true && query.state.data !== undefined && isOutage(error)
}

function isOutage(error: unknown): boolean {
  const status = statusOf(error)
  /* The dev proxy answers an empty-bodied 500 when the FastAPI server is not running. Supabase-backed
     pages (Finance, Workspace, Health, Career) still work then, so don't take the whole shell down. */
  const body = (error as { response?: { data?: unknown } } | null)?.response?.data
  if (status !== undefined && status >= 500 && (body === '' || body == null)) return false
  return status === undefined || status >= 500
}
