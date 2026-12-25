import type { NavigateFunction } from 'react-router-dom'
import { supabase } from './supabase'
import { useAuthStore } from '@ct/shared/stores/authStore'

/** Signs this browser out. The phone stays signed in: ending its session would silently stop its cloud sync. */
export async function logoutAndRedirect(navigate: NavigateFunction) {
  const { error } = await supabase.auth.signOut({ scope: 'local' }).catch((error: unknown) => ({ error }))
  // Offline, Supabase keeps the session in this browser and a reload would sign straight back in.
  if (error) for (const k of Object.keys(localStorage)) if (/^sb-.+-auth-token/.test(k)) localStorage.removeItem(k)
  useAuthStore.getState().logout()
  navigate('/login')
}
