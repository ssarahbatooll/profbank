import { describe, expect, it } from 'vitest'
import { mergeModuleWrites } from './practice'

describe('module progress merge', () => {
  it('keeps both answers and ignores a repeated mutation id', () => {
    const merged = mergeModuleWrites(
      {
        ids: ['a', 'b'],
        index: 1,
        latest: { b: { pick: 1, ok: true, skipped: false, at: 20 } },
        attempts: [{ id: 'b', pick: 1, ok: true, skipped: false, at: 20, mutationId: 'm2' }],
      },
      {
        ids: ['a', 'b'],
        index: 0,
        latest: { a: { pick: 0, ok: false, skipped: false, at: 10 } },
        attempts: [
          { id: 'a', pick: 0, ok: false, skipped: false, at: 10, mutationId: 'm1' },
          { id: 'b', pick: 1, ok: true, skipped: false, at: 20, mutationId: 'm2' },
        ],
      },
    )
    expect(merged.latest.a?.ok).toBe(false)
    expect(merged.latest.b?.ok).toBe(true)
    expect(merged.attempts).toHaveLength(2)
    expect(merged.index).toBe(1)
  })
})
