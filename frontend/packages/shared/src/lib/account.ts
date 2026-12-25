import type { UserProfile } from '../stores/authStore'

/** Secondary identity line for profile surfaces (header, account popovers). Never the raw email address. */
export function accountLabel(user: Pick<UserProfile, 'auth_provider'> | null | undefined): string {
  return user?.auth_provider === 'google' ? 'Google account' : 'Personal account'
}
