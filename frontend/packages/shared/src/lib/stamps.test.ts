import { describe, expect, it, vi } from 'vitest'
import { observe, stampNow } from './stamps'

describe('stampNow', () => {
  it('is the clock when nothing newer was seen', () => {
    vi.useFakeTimers({ now: 5_000 })
    observe([{ updated_at: 4_000 }, { updated_at: null }, {}])
    observe(undefined)
    expect(stampNow()).toBe(5_000)
    vi.useRealTimers()
  })

  it('beats a record the phone stamped later than this computer’s clock', () => {
    vi.useFakeTimers({ now: 5_000 })
    observe([{ updated_at: 65_000 }])
    expect(stampNow()).toBe(65_001)
    vi.useRealTimers()
  })
})
