/** Health & Body on web: mirrors mobile/src/modules/health (schema `health`). Ids/timestamps/tombstones as in planner.ts. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { optimistic, thenRefetch } from './optimistic'
import { supabase } from '@ct/shared/lib/supabase'
import { newId, now, type Stamped0 } from './data'
import { addDays, todayKey } from './planner'

const hl = () => supabase.schema('health')
export type ExerciseKind = 'strength' | 'cardio' | 'mobility'
export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'other'
export type Routine = 'morning' | 'evening' | 'anytime'
export type HabitSchedule = 'daily' | 'weekdays' | 'custom'
export type BodyKind = 'weight' | 'body_fat' | 'waist'
export const EXERCISE_KINDS: ExerciseKind[] = ['strength', 'cardio', 'mobility']
export const SLOTS: { value: Exclude<MealSlot, 'other'>; label: string }[] = [{ value: 'breakfast', label: 'Breakfast' }, { value: 'lunch', label: 'Lunch' }, { value: 'snack', label: 'Snack' }, { value: 'dinner', label: 'Dinner' }]
export const ROUTINES: Routine[] = ['morning', 'evening', 'anytime']
export const BODY_LABEL: Record<BodyKind, { label: string; unit: string }> = { weight: { label: 'Weight', unit: 'kg' }, body_fat: { label: 'Body fat', unit: '%' }, waist: { label: 'Waist', unit: 'cm' } }
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/** Phone defaults (daily targets live in phone settings and are not synced). */
export const DEFAULT_TARGETS = { kcal: 2200, proteinG: 120, carbsG: 250, fatG: 70 }

export interface Exercise extends Stamped0 { id: string; name: string; kind: ExerciseKind; muscle_group: string | null; equipment: string | null; note: string | null }
export interface WorkoutPlan extends Stamped0 { id: string; name: string; note: string | null; color: string; archived: boolean; sort_order: number }
export interface PlanItem extends Stamped0 { id: string; plan_id: string; exercise_id: string; sort_order: number; sets: number; reps: string | null; weight_kg: number | null; duration_min: number | null; rest_sec: number | null; note: string | null }
export interface ScheduleRow extends Stamped0 { id: string; weekday: number; plan_id: string; time: string | null }
export interface Session extends Stamped0 { id: string; plan_id: string | null; name: string; started_at: number; ended_at: number | null; note: string | null; rating: number | null; health_connect_id: string | null }
export interface WSet extends Stamped0 { id: string; session_id: string; exercise_id: string; set_index: number; reps: number | null; weight_kg: number | null; duration_sec: number | null; distance_m: number | null; done: boolean }
export interface Food extends Stamped0 { id: string; name: string; serving_label: string | null; kcal: number; protein_g: number; carbs_g: number; fat_g: number; favourite: boolean }
export interface Meal extends Stamped0 { id: string; date: string; slot: MealSlot; food_id: string | null; name: string; quantity: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; planned: boolean; eaten_at: number | null }
export interface Habit extends Stamped0 { id: string; name: string; icon: string; color: string; routine: Routine; schedule: HabitSchedule; days: string | null; target: number; unit: string | null; remind_time: string | null; archived: boolean; sort_order: number }
export interface HabitLog extends Stamped0 { id: string; habit_id: string; date: string; count: number }
export interface BodyMetric extends Stamped0 { id: string; date: string; kind: BodyKind; value: number }

async function all<T>(table: string): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await hl().from(table).select('*').is('deleted_at', null).order('id').range(from, from + 999)
    if (error) throw error
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < 1000) break
  }
  return out
}
const q = <T,>(table: string) => () => useQuery({ queryKey: ['hl', table], queryFn: () => all<T>(table) })
export const useExercises = q<Exercise>('exercises')
export const usePlans = q<WorkoutPlan>('workout_plans')
export const usePlanItems = q<PlanItem>('workout_plan_items')
export const useSchedule = q<ScheduleRow>('workout_schedule')
export const useSessions = q<Session>('workout_sessions')
export const useSets = q<WSet>('workout_sets')
export const useFoods = q<Food>('foods')
export const useMeals = q<Meal>('meals')
export const useHabits = q<Habit>('habits')
export const useHabitLogs = q<HabitLog>('habit_logs')
export const useBodyMetrics = q<BodyMetric>('body_metrics')

// ── Logic (ports of logic/habits.ts, workouts.ts, diet.ts) ──────────────────────────────────────
const wd = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getDay() }
export const parseDays = (t: string | null) => [...new Set((t ?? '').split(',').map((s) => parseInt(s, 10)).filter((n) => n >= 0 && n <= 6))].sort()
export const isScheduledOn = (h: Pick<Habit, 'schedule' | 'days'>, date: string) => h.schedule === 'daily' ? true : h.schedule === 'weekdays' ? wd(date) >= 1 && wd(date) <= 5 : parseDays(h.days).includes(wd(date))
export const isDone = (count: number | undefined, target: number) => (count ?? 0) >= Math.max(1, target)
export type HabitRule = Pick<Habit, 'schedule' | 'days' | 'target'>
/** How far back streaks look (the phone loads this much history). */
const HISTORY_DAYS = 400
/** A streak survives one missed day in any seven scheduled days; the missed day itself isn't counted. */
const DONE_BETWEEN_MISSES = 6
/** Scheduled days done, back from `today` until a miss that isn't forgiven. An open today doesn't break it. */
export function currentStreak(h: HabitRule, counts: ReadonlyMap<string, number>, today: string): number {
  let streak = 0, sinceMiss = Infinity
  for (let i = 0; i <= HISTORY_DAYS; i++) {
    const d = addDays(today, -i)
    if (!isScheduledOn(h, d)) continue
    if (isDone(counts.get(d), h.target)) { streak++; sinceMiss++ }
    else if (i === 0) continue
    else if (sinceMiss >= DONE_BETWEEN_MISSES) sinceMiss = 0
    else break
  }
  return streak
}
/** The most scheduled days done in one streak up to `today`, by the same rule. */
export function longestStreak(h: HabitRule, counts: ReadonlyMap<string, number>, today: string): number {
  let best = 0, run = 0, sinceMiss = Infinity
  for (let i = HISTORY_DAYS; i >= 0; i--) {
    const d = addDays(today, -i)
    if (!isScheduledOn(h, d)) continue
    if (isDone(counts.get(d), h.target)) { run++; sinceMiss++; best = Math.max(best, run) }
    else {
      // Two misses too close together: the streak restarts after the earlier one.
      if (sinceMiss < DONE_BETWEEN_MISSES) run = sinceMiss
      sinceMiss = 0
    }
  }
  return best
}
export function scheduleLabel(h: Pick<Habit, 'schedule' | 'days'>) { return h.schedule === 'daily' ? 'Every day' : h.schedule === 'weekdays' ? 'Weekdays' : parseDays(h.days).map((d) => WEEKDAYS[d]).join(', ') || 'No days' }
export const setVolume = (s: Pick<WSet, 'reps' | 'weight_kg' | 'done'>) => (s.done && s.reps && s.weight_kg ? s.reps * s.weight_kg : 0)
export const macros = (ms: Meal[]) => ms.reduce((a, m) => ({ kcal: a.kcal + m.kcal, proteinG: a.proteinG + m.protein_g, carbsG: a.carbsG + m.carbs_g, fatG: a.fatG + m.fat_g }), { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 })
export const displaySlot = (s: MealSlot): Exclude<MealSlot, 'other'> => (s === 'other' ? 'snack' : s)
export const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`)
export const startOfWeek = (k: string) => addDays(k, -((wd(k) + 6) % 7))
export { todayKey, addDays }

/** Rows shown before the server has given them an id. */
const UNSAVED = 'unsaved-'
/** Habit counts save one after another, so quick taps can't race each other into two rows for one day. */
let habitQueue: Promise<unknown> = Promise.resolve()
let habitsWaiting = 0

// ── Writes ───────────────────────────────────────────────────────────────────────────────────────
/** Deletes take the visible record last, so a delete that fails half-way can be tried again. */
export function useHealthActions() {
  const qc = useQueryClient(); const done = () => qc.invalidateQueries({ queryKey: ['hl'] })
  const upsert = async (table: string, row: Record<string, unknown>) => {
    const t = now(); const isNew = !row.id
    const { error } = await hl().from(table).upsert({ ...row, id: row.id ?? newId(), updated_at: t, ...(isNew ? { created_at: t, deleted_at: null } : {}) }, { onConflict: 'user_id,id' }); if (error) throw error
  }
  const tomb = async (table: string, col: string, ids: string[]) => {
    if (!ids.length) return; const t = now()
    const { error } = await hl().from(table).update({ deleted_at: t, updated_at: t }).in(col, ids).is('deleted_at', null); if (error) throw error
  }
  const m = <A,>(fn: (a: A) => Promise<unknown>) => (a: A) => thenRefetch(fn(a), done)
  /** An edit to a row already on screen shows at once. */
  const edit = <T extends { id: string }>(table: string, r: Partial<T>, work: () => Promise<unknown>) =>
    r.id ? optimistic<T>(qc, ['hl', table], (rows) => rows.map((x) => (x.id === r.id ? { ...x, ...r } : x)), work) : work()
  return {
    saveExercise: m((r: Partial<Exercise> & { name: string }) => upsert('exercises', { kind: 'strength', ...r })),
    deleteExercise: m((id: string) => tomb('exercises', 'id', [id])),
    savePlan: m((r: Partial<WorkoutPlan> & { name: string }) => upsert('workout_plans', { color: 'rose', archived: false, sort_order: 0, ...r })),
    deletePlan: m(async (id: string) => { await tomb('workout_plan_items', 'plan_id', [id]); await tomb('workout_schedule', 'plan_id', [id]); await tomb('workout_plans', 'id', [id]) }),
    savePlanItem: m((r: Partial<PlanItem> & { plan_id: string; exercise_id: string }) => upsert('workout_plan_items', { sort_order: 0, sets: 3, ...r })),
    deletePlanItem: m((id: string) => tomb('workout_plan_items', 'id', [id])),
    setSchedule: m(async ({ weekday, plan_id, time, existing }: { weekday: number; plan_id: string | null; time: string | null; existing: ScheduleRow[] }) => {
      await tomb('workout_schedule', 'id', existing.filter((s) => s.weekday === weekday).map((s) => s.id))
      if (plan_id) await upsert('workout_schedule', { weekday, plan_id, time })
    }),
    saveSession: m((r: Partial<Session> & { name: string; started_at: number }) => upsert('workout_sessions', r)),
    deleteSession: m(async (id: string) => { await tomb('workout_sets', 'session_id', [id]); await tomb('workout_sessions', 'id', [id]) }),
    saveSet: m((r: Partial<WSet> & { session_id: string; exercise_id: string }) => edit<WSet>('workout_sets', r, () => upsert('workout_sets', { set_index: 0, done: false, ...r }))),
    deleteSets: m((ids: string[]) => tomb('workout_sets', 'id', ids)),
    saveFood: m((r: Partial<Food> & { name: string }) => upsert('foods', { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, favourite: false, ...r })),
    deleteFood: m((id: string) => tomb('foods', 'id', [id])),
    saveMeal: m((r: Partial<Meal> & { date: string; name: string }) => edit<Meal>('meals', r, () => upsert('meals', { slot: 'other', quantity: 1, kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, planned: false, ...r }))),
    deleteMeal: m((id: string) => tomb('meals', 'id', [id])),
    saveHabit: m((r: Partial<Habit> & { name: string }) => upsert('habits', { icon: 'circle', color: 'teal', routine: 'anytime', schedule: 'daily', target: 1, archived: false, sort_order: 0, ...r })),
    deleteHabit: m(async (id: string) => { await tomb('habit_logs', 'habit_id', [id]); await tomb('habits', 'id', [id]) }),
    /** Set a day's count for a habit. One row per habit+day, as on the phone: a cleared day's row is
     *  brought back, because the phone rejects a second row for the same day. */
    setHabitCount: async ({ habit_id, date, count, existing }: { habit_id: string; date: string; count: number; existing: HabitLog | undefined }) => {
      const mine = (l: HabitLog) => l.habit_id === habit_id && l.date === date
      const save = async () => {
        let row = existing?.id.startsWith(UNSAVED) ? undefined : existing
        if (count <= 0 && row) return tomb('habit_logs', 'id', [row.id])
        if (!row) {
          const { data, error } = await hl().from('habit_logs').select('*').eq('habit_id', habit_id).eq('date', date).order('created_at').limit(1).retry(false); if (error) throw error
          row = (data as HabitLog[] | null)?.[0]
        }
        if (count <= 0) return row && tomb('habit_logs', 'id', [row.id])
        await upsert('habit_logs', { ...row, habit_id, date, count, deleted_at: null })
      }
      const t = now(); const shown: HabitLog = existing ? { ...existing, count } : { id: `${UNSAVED}${habit_id}-${date}`, habit_id, date, count, created_at: t, updated_at: t, deleted_at: null }
      habitsWaiting++
      const inTurn = () => (habitQueue = habitQueue.catch(() => undefined).then(save))
      const saved = optimistic<HabitLog>(qc, ['hl', 'habit_logs'], (rows) => [...rows.filter((l) => !mine(l)), ...(count > 0 ? [shown] : [])], inTurn)
      // Refetch once the last tap is saved: an earlier answer would show an old count.
      await thenRefetch(saved, async () => { if (--habitsWaiting === 0) await done() })
    },
    saveBody: m((r: Partial<BodyMetric> & { date: string; kind: BodyKind; value: number }) => upsert('body_metrics', r)),
    deleteBody: m((id: string) => tomb('body_metrics', 'id', [id])),
  }
}
