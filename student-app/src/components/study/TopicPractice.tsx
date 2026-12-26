'use client'

import type { CatalogItem } from '@/lib/study-insights'
import type { Progress } from '@/lib/engine'
import { latestByQuestion } from '@/lib/module-practice'
import { bankTopicsFor, groupsForSubject, hasSubtopics, mainTopicFor } from '@/lib/topic-groups'
import { PageIntro } from './StudyDesign'

export type TopicSummary = {
  topic: string
  count: number
  attempted: number
}

export function subtopicSummaries(
  subject: string,
  mainTopic: string,
  catalog: CatalogItem[],
  progress: Progress,
): TopicSummary[] {
  const latest = latestByQuestion(progress)
  return bankTopicsFor(subject, mainTopic).map((topic) => {
    const items = catalog.filter((item) => item.subject === subject && item.topic === topic)
    return {
      topic,
      count: items.length,
      attempted: items.filter((item) => latest.has(item.id)).length,
    }
  })
}

export function SubtopicSelect({
  subject,
  mainTopic,
  value,
  catalog,
  progress,
  onTopic,
}: {
  subject: string
  mainTopic: string
  value: string
  catalog: CatalogItem[]
  progress: Progress
  onTopic: (topic: string) => void
}) {
  if (!hasSubtopics(subject, mainTopic)) return null
  const rows = subtopicSummaries(subject, mainTopic, catalog, progress)
  return (
    <label className="pb-subtopic-select">
      <span>Subtopic</span>
      <select
        className="pb-select"
        value={value}
        aria-label={`${mainTopic} subtopics`}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onTopic(event.target.value)}
      >
        <option value={mainTopic}>All {mainTopic}</option>
        {rows.map((row) => (
          <option key={row.topic} value={row.topic}>
            {row.topic} ({row.attempted}/{row.count})
          </option>
        ))}
      </select>
    </label>
  )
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
  onReset,
  onBack,
}: {
  subject: string
  catalog: CatalogItem[]
  progress: Progress
  onTopic: (topic: string) => void
  onReset?: (topic: string) => void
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
        description="Open a main topic, or choose a subtopic from its dropdown."
      />
      <p className="pb-helper">
        {attempted} of {total} questions attempted in this module
      </p>
      <div className="pb-topic-grid">
        {topics.map((row) => (
          <div key={row.topic} className="pb-panel pb-topic-card">
            <button
              type="button"
              className="pb-topic-card__open"
              onClick={() => onTopic(row.topic)}
            >
              <strong>{row.topic}</strong>
              <span>
                {row.attempted}/{row.count}
              </span>
            </button>
            <SubtopicSelect
              subject={subject}
              mainTopic={row.topic}
              value={row.topic}
              catalog={catalog}
              progress={progress}
              onTopic={onTopic}
            />
            {onReset && row.attempted > 0 && (
              <button type="button" className="pb-button-ghost" onClick={() => onReset(row.topic)}>
                Reset {row.topic}
              </button>
            )}
          </div>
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
  const currentMain = mainTopicFor(subject, topic)
  return (
    <nav className="pb-topic-rail" aria-label={`${subject} topics`}>
      <p className="pb-eyebrow">{subject}</p>
      {onBack && (
        <button type="button" className="pb-topic-rail__item" onClick={onBack}>
          <span>All topics</span>
        </button>
      )}
      {topics.map((row) => (
        <div key={row.topic} className="pb-topic-rail__group">
          <button
            type="button"
            className={`pb-topic-rail__item${row.topic === currentMain ? ' is-current' : ''}`}
            aria-current={row.topic === currentMain ? 'page' : undefined}
            onClick={() => onTopic(row.topic)}
          >
            <span>{row.topic}</span>
            <small>
              {row.attempted}/{row.count}
            </small>
          </button>
          {row.topic === currentMain && (
            <SubtopicSelect
              subject={subject}
              mainTopic={row.topic}
              value={topic}
              catalog={catalog}
              progress={progress}
              onTopic={onTopic}
            />
          )}
        </div>
      ))}
    </nav>
  )
}
