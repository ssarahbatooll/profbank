'use client'

import type { CatalogItem } from '@/lib/study-insights'
import type { Progress } from '@/lib/engine'
import { latestByQuestion } from '@/lib/module-practice'
import { groupsForSubject, mainTopicFor } from '@/lib/topic-groups'
import { PageIntro } from './StudyDesign'

export type TopicSummary = {
  topic: string
  count: number
  attempted: number
}

export function topicSummaries(subject: string, catalog: CatalogItem[], progress: Progress): TopicSummary[] {
  const latest = latestByQuestion(progress)
  const map = new Map<string, TopicSummary>()
  for (const group of groupsForSubject(subject)) {
    map.set(group.topic, { topic: group.topic, count: 0, attempted: 0 })
  }
  for (const item of catalog) {
    if (item.subject !== subject) continue
    const topic = mainTopicFor(subject, item.topic)
    const current = map.get(topic) ?? { topic, count: 0, attempted: 0 }
    current.count++
    if (latest.has(item.id)) current.attempted++
    map.set(topic, current)
  }
  const ordered = groupsForSubject(subject)
    .map((group) => map.get(group.topic))
    .filter((row): row is TopicSummary => Boolean(row && row.count))
  const extras = [...map.values()].filter(
    (row) => row.count && !ordered.some((known) => known.topic === row.topic),
  )
  return [...ordered, ...extras]
}

export function TopicPicker({
  subject,
  catalog,
  progress,
  onTopic,
  onBack,
}: {
  subject: string
  catalog: CatalogItem[]
  progress: Progress
  onTopic: (topic: string) => void
  onBack: () => void
}) {
  const topics = topicSummaries(subject, catalog, progress)
  const total = topics.reduce((sum, row) => sum + row.count, 0)
  const attempted = topics.reduce((sum, row) => sum + row.attempted, 0)
  return (
    <>
      <PageIntro
        label={subject}
        title="Choose a topic"
        description="Open a main topic to practise its questions. Each question keeps its book subtopic as a reference."
      />
      <p className="pb-helper">
        {attempted} of {total} questions attempted in this module
      </p>
      <div className="pb-topic-grid">
        {topics.map((row) => (
          <button
            key={row.topic}
            type="button"
            className="pb-panel pb-topic-card"
            onClick={() => onTopic(row.topic)}
          >
            <strong>{row.topic}</strong>
            <span>
              {row.attempted}/{row.count}
            </span>
          </button>
        ))}
      </div>
      {!topics.length && <p className="pb-helper">Topics will appear once the question list loads.</p>}
      <button type="button" className="pb-button-ghost" onClick={onBack}>
        Back to modules
      </button>
    </>
  )
}

export function TopicRail({
  subject,
  topic,
  catalog,
  progress,
  onTopic,
  onBack,
}: {
  subject: string
  topic: string
  catalog: CatalogItem[]
  progress: Progress
  onTopic: (topic: string) => void
  onBack?: () => void
}) {
  const topics = topicSummaries(subject, catalog, progress)
  return (
    <nav className="pb-topic-rail" aria-label={`${subject} topics`}>
      <p className="pb-eyebrow">{subject}</p>
      {onBack && (
        <button type="button" className="pb-topic-rail__item" onClick={onBack}>
          <span>All topics</span>
        </button>
      )}
      {topics.map((row) => (
        <button
          key={row.topic}
          type="button"
          className={`pb-topic-rail__item${row.topic === topic ? ' is-current' : ''}`}
          aria-current={row.topic === topic ? 'page' : undefined}
          onClick={() => onTopic(row.topic)}
        >
          <span>{row.topic}</span>
          <small>
            {row.attempted}/{row.count}
          </small>
        </button>
      ))}
    </nav>
  )
}
