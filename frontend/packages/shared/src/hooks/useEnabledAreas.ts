import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { loadShared, parseAreas, type SharedArea } from '../lib/sharedSettings'

/**
 * The areas turned on in Settings › Areas & phone (`areas.enabled`, synced with the phone through
 * `settings.kv`). Same semantics as the phone: unset, malformed or empty means every area is on, and
 * until the first load finishes (or if it fails) nothing is hidden.
 */
export function useEnabledAreas(): SharedArea[] {
  const shared = useQuery({ queryKey: ['shared-settings'], queryFn: loadShared, staleTime: 30_000, meta: { inlineError: true } })
  return useMemo(() => parseAreas(shared.data?.['areas.enabled']), [shared.data])
}
