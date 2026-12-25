import { useSyncExternalStore } from 'react'

/**
 * One shared clock (the phone's `core/time/clock`): today's date as a key, checked every half minute and
 * when the tab comes back, so "today", "this month" and overdue labels roll over on their own.
 */
const key = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined
const tick = () => listeners.forEach((l) => l())

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }
}

export const useToday = (): string => useSyncExternalStore(subscribe, key, key)
