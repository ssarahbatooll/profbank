'use client'

import { ArrowRight, BookOpen, RotateCcw } from 'lucide-react'
import { PRACTICE_MODULES, moduleStats } from '@/lib/module-practice'
import type { Progress } from '@/lib/engine'
import type { CatalogItem } from '@/lib/study-insights'
import { PageIntro } from './StudyDesign'

export function PracticeHub({
  catalog,
  progress,
  meta,
  paid,
  demoLimit,
  onModule,
  onCustom,
  onRevision,
}: {
  catalog: CatalogItem[]
  progress: Progress
  meta?: { subject: string; publishedCount: number; demoAvailable?: number; locked?: boolean }[]
  paid: boolean
  demoLimit: number
  onModule: (subject: string, restart?: boolean) => void
  onCustom: () => void
  onRevision: (pool: string, subject?: string) => void
}) {
  return (
    <>
      <PageIntro
        label="Practice"
        title="Choose how you want to study"
        description="Open a module and work through its questions, create a custom test, or revise missed items."
      />
      <div className="pb-actions" style={{ marginBottom: 16 }}>
        <button type="button" className="pb-button-primary" onClick={onCustom}>
          Create a custom test
        </button>
        <button type="button" className="pb-button-ghost" onClick={() => onRevision('Incorrect')}>
          Revise incorrect questions
        </button>
      </div>
      <div className="pb-module-grid">
        {PRACTICE_MODULES.map((subject) => {
          const info = meta?.find((m) => m.subject === subject)
          const stats = moduleStats(subject, catalog, progress)
          const available = paid ? stats.published || info?.publishedCount || 0 : info?.demoAvailable ?? Math.min(demoLimit, stats.published)
          const locked = !paid && available === 0
          return (
            <section key={subject} className="pb-panel pb-flow pb-module-card">
              <p className="pb-eyebrow">{paid ? 'Full module' : 'Demo module'}</p>
              <h2>{subject}</h2>
              <dl className="pb-module-stats">
                <div><dt>Available</dt><dd>{available}</dd></div>
                <div><dt>Attempted</dt><dd>{stats.attempted}</dd></div>
                <div><dt>Remaining</dt><dd>{Math.max(0, available - stats.attempted)}</dd></div>
                <div><dt>Accuracy</dt><dd>{stats.accuracy == null ? '—' : `${stats.accuracy}%`}</dd></div>
              </dl>
              <progress aria-label={`${subject} completion`} value={stats.attempted} max={Math.max(1, available)} />
              <p className="pb-helper">{stats.completion}% of this module attempted</p>
              <div className="pb-actions">
                <button
                  type="button"
                  className="pb-button-primary"
                  disabled={locked}
                  onClick={() => onModule(subject)}
                >
                  {stats.started ? 'Continue' : 'Start'} <ArrowRight aria-hidden="true" />
                </button>
                {stats.started && (
                  <button type="button" className="pb-button-ghost" onClick={() => onModule(subject, true)}>
                    <RotateCcw aria-hidden="true" /> Repeat module
                  </button>
                )}
              </div>
              {locked && <p className="pb-helper">This demo module is not available yet.</p>}
            </section>
          )
        })}
      </div>
      <section className="pb-panel pb-flow">
        <h2><BookOpen aria-hidden="true" /> Revision</h2>
        <p className="pb-helper">Latest status is used for revision pools. Earlier attempts stay in your history.</p>
        <div className="pb-actions">
          <button type="button" className="pb-button-ghost" onClick={() => onRevision('Incorrect')}>All incorrect</button>
          {PRACTICE_MODULES.map((subject) => (
            <button key={subject} type="button" className="pb-button-ghost" onClick={() => onRevision('Incorrect', subject)}>
              Incorrect · {subject}
            </button>
          ))}
          <button type="button" className="pb-button-ghost" onClick={() => onRevision('Skipped')}>Skipped</button>
          <button type="button" className="pb-button-ghost" onClick={() => onRevision('Marked')}>Bookmarked</button>
          <button type="button" className="pb-button-ghost" onClick={() => onRevision('Attempted')}>Previously attempted</button>
        </div>
      </section>
    </>
  )
}