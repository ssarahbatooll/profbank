import { describe, expect, it } from 'vitest'
import { isPaid } from './entitlements'

describe('paid plan MCQ access', () => {
  it('treats both monthly plans as paid for the same published bank', () => {
    const future = new Date(Date.now() + 86400000).toISOString()
    expect(isPaid('standard', future)).toBe(true)
    expect(isPaid('medai', future)).toBe(true)
    expect(isPaid('demo', future)).toBe(false)
  })
})
