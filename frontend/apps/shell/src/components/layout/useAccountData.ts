import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { usePaosRealtime } from '@ct/finance/paos/realtime'
import { observe } from '@ct/shared/lib/stamps'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { clearRecent } from '@/components/commandPalette/dataSearch'

/** Keeps what is loaded live and tied to one account: signing out forgets it, another account starts afresh. */
export function useAccountData() {
  const qc = useQueryClient()
  usePaosRealtime()
  useEffect(() => qc.getQueryCache().subscribe((e) => {
    if (e.type === 'updated' && e.action.type === 'success') observe(e.query.state.data)
  }), [qc])
  useEffect(() => {
    let current = useAuthStore.getState().user?.id
    return useAuthStore.subscribe((s) => {
      if (!s.isAuthenticated) {
        current = undefined
        qc.clear()
        clearRecent()
      } else if (s.user && s.user.id !== current) {
        // Signed in as someone else in another tab.
        if (current) { clearRecent(); window.location.reload() }
        current = s.user.id
      }
    })
  }, [qc])
}
