import { describe, expect, it } from 'vitest'
import { communityUnreadCount, communityUnreadLabel } from './community-unread'

describe('community unread', () => {
  it('counts later posts from other students', () => {
    const posts = [
      { author: 'me', created: '2026-12-27T10:00:00.000Z' },
      { author: 'other', created: '2026-12-27T09:00:00.000Z' },
      { author: 'other', created: '2026-12-27T11:00:00.000Z' },
      { author: 'other', created: '2026-12-27T12:00:00.000Z' },
    ]
    expect(communityUnreadCount(posts, 'me', '2026-12-27T10:30:00.000Z')).toBe(2)
  })

  it('formats the nav badge', () => {
    expect(communityUnreadLabel(0)).toBe('')
    expect(communityUnreadLabel(1)).toBe('+1')
    expect(communityUnreadLabel(5)).toBe('+5')
    expect(communityUnreadLabel(120)).toBe('+99')
  })
})
