import { communityUnreadCount } from '@/lib/community-unread'

type Db = (path: string, body?: unknown, method?: string) => Promise<unknown>

export async function loadCommunityUnread(db: Db, userId: string, readAt: string | null | undefined) {
  const posts = (await db(
    'posts?select=author,created&order=created.desc&limit=200',
  )) as { author?: string | null; created?: string | null }[]
  return communityUnreadCount(posts ?? [], userId, readAt)
}

export async function markCommunityRead(db: Db, userId: string) {
  const readAt = new Date().toISOString()
  await db('users?id=eq.' + userId, { community_read_at: readAt }, 'PATCH')
  return readAt
}
