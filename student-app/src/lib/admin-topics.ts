import { TOPIC_GROUPS, type TopicGroup } from './topic-groups'

export const ADMIN_MODULES = Object.keys(TOPIC_GROUPS)

export function topicGroupsForSubject(subject: string): TopicGroup[] {
  return TOPIC_GROUPS[subject] ?? []
}

/** Value stored on `pb_items.topic` — subtopic when the chapter has subtopics. */
export function bankTopicForSelection(subject: string, mainTopic: string, subtopic: string): string {
  const main = mainTopic.trim()
  const sub = subtopic.trim()
  const group = topicGroupsForSubject(subject).find((g) => g.topic === main)
  if (!group) return sub || main
  if (group.subtopics.length) return sub || group.subtopics[0]
  return main
}

export function selectionValid(subject: string, mainTopic: string, subtopic: string): boolean {
  if (!ADMIN_MODULES.includes(subject) || !mainTopic.trim()) return false
  const group = topicGroupsForSubject(subject).find((g) => g.topic === mainTopic.trim())
  if (!group) return false
  if (group.subtopics.length && !subtopic.trim()) return false
  if (subtopic.trim() && !group.subtopics.includes(subtopic.trim())) return false
  return true
}