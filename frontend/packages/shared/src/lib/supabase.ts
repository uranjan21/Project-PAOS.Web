import { createClient } from '@supabase/supabase-js'
import { useAuthStore } from '../stores/authStore'
import { profileFromUser } from './profile'

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env
const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY (see apps/shell/.env.local)')
}

/** What an email or Google link brought back in the address, read before the client below clears it. */
const linkParams = typeof window === 'undefined' ? '' : `${window.location.hash.slice(1)}&${window.location.search.slice(1)}`
export const authLinkError = new URLSearchParams(linkParams).get('error_description')

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

/* The Supabase session is the source of truth for "signed in" and for who the user is. */
supabase.auth.getSession().then(({ data }) => {
  const st = useAuthStore.getState()
  st.setAuthenticated(!!data.session)
  st.setUser(data.session ? profileFromUser(data.session.user) : null)
})
supabase.auth.onAuthStateChange((_event, session) => {
  const st = useAuthStore.getState()
  if (session) {
    st.setAuthenticated(true)
    st.setUser(profileFromUser(session.user))
  } else if (st.isAuthenticated) st.logout()
})
