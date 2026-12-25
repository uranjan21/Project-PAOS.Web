import type { User } from '@supabase/supabase-js'
import type { UserProfile } from '../stores/authStore'

/** The signed-in person as the web app shows them, read from the Supabase session user. */
export function profileFromUser(u: User): UserProfile {
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
  const email = u.email ?? ''
  const provider = (u.app_metadata as { provider?: string } | undefined)?.provider
  return {
    id: u.id,
    email,
    name: text(meta.name) ?? text(meta.full_name) ?? email.split('@')[0] ?? '',
    picture_url: text(meta.avatar_url) ?? text(meta.picture),
    auth_provider: provider === 'google' ? 'google' : 'email',
    email_verified: !!u.email_confirmed_at,
  }
}
