'use client'

import { MoreHorizontal, RotateCcw } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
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
  const selected = value === mainTopic
    ? `All ${mainTopic}`
    : `${value}${rows.find((row) => row.topic === value) ? ` (${rows.find((row) => row.topic === value)!.attempted}/${rows.find((row) => row.topic === value)!.count})` : ''}`
  return (
    <div className="pb-subtopic-select">
      <span>Subtopic</span>
      <details className="pb-subtopic-picker">
        <summary aria-label={`${mainTopic} subtopics`}><span>{selected}</span></summary>
        <div className="pb-subtopic-picker__list" role="listbox" aria-label={`${mainTopic} subtopics`}>
          <button
            type="button"
            role="option"
            aria-selected={value === mainTopic}
            className="pb-subtopic-picker__option"
            onClick={(event) => {
              onTopic(mainTopic)
              event.currentTarget.closest('details')?.removeAttribute('open')
            }}
          >
            All {mainTopic}
          </button>
          {rows.map((row) => (
            <button
              key={row.topic}
              type="button"
              role="option"
              aria-selected={value === row.topic}
              className="pb-subtopic-picker__option"
              onClick={(event) => {
                onTopic(row.topic)
                event.currentTarget.closest('details')?.removeAttribute('open')
              }}
            >
              {row.topic} ({row.attempted}/{row.count})
            </button>
          ))}
        </div>
      </details>
    </div>
  )
}

export function TopicResetMenu({
  topic,
  onReset,
}: {
  topic: string
  onReset: () => void
}) {
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    function hide(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', hide)
    return () => window.removeEventListener('mousedown', hide)
  }, [open])

  return (
    <div className="pb-topic-menu" ref={root}>
      <button
        type="button"
        className="pb-icon-button"
        aria-label={`More actions for ${topic}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal aria-hidden="true" />
      </button>
      {open && (
        <div className="pb-topic-menu__list" role="menu">
          <button
            type="button"
            role="menuitem"
            className="pb-topic-menu__item"
            onClick={() => {
              setOpen(false)
              setConfirm(true)
            }}
          >
            <RotateCcw aria-hidden="true" />
            Reset progress
          </button>
        </div>
      )}
      {confirm && (
        <Dialog titleId={titleId} onClose={() => setConfirm(false)}>
          <div className="pb-reset-confirm">
            <h2 id={titleId}>Reset progress?</h2>
            <p>
              This clears your attempts for {topic}. You can practise these questions again from the start.
            </p>
            <div className="pb-actions">
              <button type="button" className="pb-button-ghost" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="pb-button-primary"
                onClick={() => {
                  setConfirm(false)
                  onReset()
                }}
              >
                Reset progress
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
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

function TopicCard({
  row,
  subject,
  catalog,
  progress,
  onTopic,
  onReset,
}: {
  row: TopicSummary
  subject: string
  catalog: CatalogItem[]
  progress: Progress
  onTopic: (topic: string) => void
  onReset?: (topic: string) => void
}) {
  const [selected, setSelected] = useState(row.topic)
  return (
    <div className="pb-panel pb-topic-card">
      <div className="pb-topic-card__head">
        <div className="pb-topic-card__open">
          <strong>{row.topic}</strong>
          <span>
            {row.attempted}/{row.count}
          </span>
        </div>
        {onReset && row.attempted > 0 && (
          <TopicResetMenu topic={row.topic} onReset={() => onReset(row.topic)} />
        )}
      </div>
      <SubtopicSelect
        subject={subject}
        mainTopic={row.topic}
        value={selected}
        catalog={catalog}
        progress={progress}
        onTopic={setSelected}
      />
      <button type="button" className="pb-button-primary" onClick={() => onTopic(selected)}>
        Go to topic
      </button>
    </div>
  )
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
        description="Choose a main topic or subtopic, then use Go to topic."
      />
      <p className="pb-helper">
        {attempted} of {total} questions attempted in this module
      </p>
      <div className="pb-topic-grid">
        {topics.map((row) => (
          <TopicCard
            key={row.topic}
            row={row}
            subject={subject}
            catalog={catalog}
            progress={progress}
            onTopic={onTopic}
            onReset={onReset}
          />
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
