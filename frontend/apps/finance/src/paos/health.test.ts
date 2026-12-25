import { describe, expect, it, vi } from 'vitest'

vi.mock('@ct/shared/lib/supabase', () => ({ supabase: {} }))
import { addDays, currentStreak, longestStreak, type HabitRule } from './health'

// The phone's streak cases (mobile/src/__tests__/health-habits.test.ts): both apps must agree.
const MON = '2026-12-07'
const daily: HabitRule = { schedule: 'daily', days: null, target: 1 }
const weekdays: HabitRule = { schedule: 'weekdays', days: null, target: 1 }
const counts = (entries: Record<string, number>) => new Map(Object.entries(entries))

describe('habit streaks match the phone', () => {
  it('counts back from today and keeps the streak while today is still open', () => {
    const c = counts({ '2026-12-04': 1, '2026-12-05': 1, '2026-12-06': 1 })
    expect(currentStreak(daily, c, MON)).toBe(3)
    c.set(MON, 1)
    expect(currentStreak(daily, c, MON)).toBe(4)
  })

  it('forgives one missed day but not a second one soon after', () => {
    const c = counts({ '2026-12-02': 1, '2026-12-03': 1, '2026-12-05': 1, '2026-12-06': 1, [MON]: 1 })
    expect(currentStreak(daily, c, MON)).toBe(5)
    c.delete('2026-12-02')
    c.set('2026-12-01', 1)
    expect(currentStreak(daily, c, MON)).toBe(4)
  })

  it('breaks on two missed days in a row, and grows back when they are corrected', () => {
    const c = counts({ '2026-12-02': 1, '2026-12-03': 1, '2026-12-06': 1, [MON]: 1 })
    expect(currentStreak(daily, c, MON)).toBe(2)
    c.set('2026-12-05', 1)
    expect(currentStreak(daily, c, MON)).toBe(5)
  })

  it('counts scheduled days, so a weekly habit can’t skip every other week', () => {
    const mondays: HabitRule = { schedule: 'custom', days: '1', target: 1 }
    const c = counts({ [MON]: 1, '2026-11-23': 1, '2026-11-09': 1, '2026-10-26': 1 })
    expect(currentStreak(mondays, c, MON)).toBe(2)
  })

  it('matches the rule checked the slow way, and never beats the best', () => {
    const from = '2026-11-08'
    const stretch = (done: boolean[], a: number, b: number) => {
      const misses = done.flatMap((d, i) => (!d && i >= a && i <= b ? [i] : []))
      return misses.every((m, k) => k === 0 || m - misses[k - 1] >= 7) ? done.slice(a, b + 1).filter(Boolean).length : 0
    }
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let round = 0; round < 300; round++) {
      const done = Array.from({ length: 30 }, () => random() < 0.8)
      const c = new Map(done.flatMap((d, i) => (d ? [[addDays(from, i), 1] as const] : [])))
      const end = done[29] ? 29 : 28
      let best = 0, current = 0
      for (let a = 0; a < 30; a++) {
        for (let b = a; b < 30; b++) best = Math.max(best, stretch(done, a, b))
        if (a <= end) current = Math.max(current, stretch(done, a, end))
      }
      expect(currentStreak(daily, c, MON)).toBe(current)
      expect(longestStreak(daily, c, MON)).toBe(best)
    }
  })

  it('skips unscheduled days', () => {
    expect(currentStreak(weekdays, counts({ '2026-12-03': 1, '2026-12-04': 1, [MON]: 1 }), MON)).toBe(3)
  })

  it('needs the target count to count a day', () => {
    const water: HabitRule = { schedule: 'daily', days: null, target: 8 }
    expect(currentStreak(water, counts({ '2026-12-05': 8, '2026-12-06': 5 }), MON)).toBe(1)
    expect(currentStreak(water, counts({ '2026-12-05': 9, '2026-12-06': 8 }), MON)).toBe(2)
  })

  it('finds the longest run', () => {
    const c = counts({ '2026-12-01': 1, '2026-12-02': 1, '2026-12-03': 1, '2026-12-05': 1 })
    expect(longestStreak(daily, c, MON)).toBe(4)
    c.delete('2026-12-02')
    expect(longestStreak(daily, c, MON)).toBe(2)
  })
})
