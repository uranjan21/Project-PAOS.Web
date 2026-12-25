import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_PALETTE_ID, type TextSize } from '@ct/shared/theme/palettes'

export type ThemeMode = 'dark' | 'light' | 'auto'

/** What is on screen for a stored mode. */
export const resolveMode = (mode: ThemeMode): 'light' | 'dark' =>
  mode !== 'auto' ? mode : typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

interface UIState {
  sidebarOpen: boolean
  setSidebarOpen: (v: boolean) => void
  toggleSidebar: () => void

  theme: ThemeMode
  setTheme: (t: ThemeMode) => void
  toggleTheme: () => void

  textSize: TextSize
  setTextSize: (s: TextSize) => void

  palette: string
  setPalette: (p: string) => void

  cmdPaletteOpen: boolean
  setCmdPaletteOpen: (v: boolean) => void

  recentPages: string[]
  pushRecentPage: (path: string) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: false,  // starts closed — desktop CSS always shows it; mobile starts hidden
      setSidebarOpen: (v) => set({ sidebarOpen: v }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

      theme: 'light',
      setTheme: (t) => set({ theme: t }),
      toggleTheme: () => set((s) => ({ theme: resolveMode(s.theme) === 'dark' ? 'light' : 'dark' })),

      textSize: 'default',
      setTextSize: (textSize) => set({ textSize }),

      palette: DEFAULT_PALETTE_ID,
      setPalette: (p) => set({ palette: p }),

      cmdPaletteOpen: false,
      setCmdPaletteOpen: (v) => set({ cmdPaletteOpen: v }),

      recentPages: [],
      pushRecentPage: (path) => set((s) => {
        const filtered = s.recentPages.filter(p => p !== path)
        return { recentPages: [path, ...filtered].slice(0, 5) }
      }),
    }),
    { name: 'ct-ui', partialize: (s) => ({ theme: s.theme, palette: s.palette, textSize: s.textSize }) }  // don't persist sidebarOpen — desktop always shows; mobile always starts closed
  )
)

