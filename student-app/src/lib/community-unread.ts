export type CommunityPostStamp = {
  author?: string | null
  created?: string | null
}

export function communityUnreadCount(
  posts: CommunityPostStamp[],
  userId: string,
  readAt: string | null | undefined,
): number {
  const since = readAt ? Date.parse(readAt) : 0
  const cutoff = Number.isFinite(since) ? since : 0
  return posts.filter((post) => {
    if (!post.created || post.author === userId) return false
    const at = Date.parse(post.created)
    return Number.isFinite(at) && at > cutoff
  }).length
}

export function communityUnreadLabel(count: number): string {
  if (count <= 0) return ''
  return `+${Math.min(count, 99)}`
}
