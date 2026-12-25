import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { resetAnalytics } from '../lib/analytics'

export interface UserProfile {
  id: string
  email: string
  name: string
  picture_url: string | null
  auth_provider: string
  email_verified?: boolean
}

interface AuthState {
  isAuthenticated: boolean
  user: UserProfile | null
  setAuthenticated: (v: boolean) => void
  setUser: (user: UserProfile | null) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      setAuthenticated: (v) => set({ isAuthenticated: v }),
      setUser: (user) => set({ user }),
      logout: () => { resetAnalytics(); set({ isAuthenticated: false, user: null }) },
    }),
    {
      name: 'ct-auth',
      partialize: (s) => ({ isAuthenticated: s.isAuthenticated }),
    }
  )
)
