import { beforeEach, describe, expect, it, vi } from 'vitest'

const signOut = vi.hoisted(() => vi.fn())
vi.mock('./supabase', () => ({ supabase: { auth: { signOut } } }))
import { useAuthStore } from '../stores/authStore'
import { logoutAndRedirect } from './logout'

describe('logoutAndRedirect', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('sb-local-auth-token', 'session')
    localStorage.setItem('other', 'kept')
    useAuthStore.getState().setAuthenticated(true)
  })

  it('signs out this browser only, so the phone keeps syncing', async () => {
    signOut.mockResolvedValue({ error: null })
    const navigate = vi.fn()
    await logoutAndRedirect(navigate)
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(navigate).toHaveBeenCalledWith('/login')
  })

  it.each([['returns an error', () => Promise.resolve({ error: new Error('offline') })], ['throws', () => Promise.reject(new Error('offline'))]])(
    'forgets the session offline, when signOut %s', async (_name, impl) => {
      signOut.mockImplementation(impl)
      await logoutAndRedirect(vi.fn())
      expect(localStorage.getItem('sb-local-auth-token')).toBeNull()
      expect(localStorage.getItem('other')).toBe('kept')
      expect(useAuthStore.getState().isAuthenticated).toBe(false)
    })
})
