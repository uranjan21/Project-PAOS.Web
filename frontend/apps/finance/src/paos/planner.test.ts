import { describe, expect, it } from 'vitest'
import { doneRows, type Task } from './planner'

const task = (over: Partial<Task>): Task => ({
  id: 'water', title: 'Water plants', notes: null, area: null, project_id: null, parent_id: null, due_date: '2026-12-22', repeat: 'daily', repeat_days: null,
  goal_id: null, milestone_id: null, remind_at: null, done_at: null, started_at: null, created_at: 1, updated_at: 1, deleted_at: null, ...over,
} as Task)

describe('ticking a repeating task', () => {
  const water = task({}); const sub = task({ id: 'balcony', title: 'Balcony', parent_id: 'water', due_date: null, repeat: 'none' })

  it('gives the next one the same id on every device, as the phone does', () => {
    const ids = (at: number) => doneRows(water, [water, sub], at, at).map((x) => x.id)
    expect(ids(100)).toEqual(['water', 'balcony', 'water~2026-12-22', 'balcony~2026-12-22'])
    expect(ids(200)).toEqual(ids(100))
    const next = doneRows(water, [water], 100, 100)[1]
    expect(doneRows({ ...next, due_date: '2026-12-23' }, [next], 200, 200)[1].id).toBe('water~2026-12-23')
  })

  it('never replaces a task still in use', () => {
    const next = task({ id: 'water~2026-12-22' })
    expect(doneRows(water, [water, next], 100, 100)[1].id).not.toBe(next.id)
    expect(new Set(doneRows(next, [next], 100, 100).map((x) => x.id)).size).toBe(2)
  })
})
