import { describe, expect, it } from 'vitest'
import { allocateUniqueUsername, baseUsernameFromEmail } from './username-from-email'

describe('baseUsernameFromEmail', () => {
  it('normalizes local part', () => {
    expect(baseUsernameFromEmail('Sarah.Batool@gmail.com')).toBe('sarah_batool')
  })

  it('pads short locals', () => {
    expect(baseUsernameFromEmail('ab@x.com').length).toBeGreaterThanOrEqual(3)
  })
})

describe('allocateUniqueUsername', () => {
  it('appends suffix when taken', async () => {
    const taken = new Set(['sarah_batool'])
    const u = await allocateUniqueUsername('sarah.batool@gmail.com', async (name) => taken.has(name))
    expect(u).not.toBe('sarah_batool')
    expect(u.startsWith('sarah_batool')).toBe(true)
  })
})