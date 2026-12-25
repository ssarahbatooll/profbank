'use client'

import { Bookmark, CalendarDays, Check, ChevronRight, CreditCard, Layers, MessageSquare, NotebookPen, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import type { Progress, StudyItem } from '@/lib/engine'
import { examDays, shiftDate, studyDate } from '@/lib/study-insights'
import type { Question } from './Practice'
import { EmptyState, PageIntro, StudySkeleton } from './StudyDesign'

export function StudyList({ kind, items, exam, busy, onAdd, onToggle, onRemove }: {
  kind: 'tasks' | 'cards'; items: StudyItem[]; exam?: string; busy: boolean;
  onAdd: (data: Record<string, unknown>) => Promise<boolean>; onToggle: (index: number) => void; onRemove: (index: number) => void;
}) {
  const cards = kind === 'cards'
  const [composer, setComposer] = useState(false)
  const today = studyDate()
  const indexed = items.map((item, index) => ({ item, index }))
  const groups = cards ? [['Ready to review', indexed.filter(({ item }) => !item.done)], ['Learned', indexed.filter(({ item }) => item.done)]] as const :
    [['Today', indexed.filter(({ item }) => !item.done && item.detail === today)], ['Upcoming', indexed.filter(({ item }) => !item.done && item.detail > today)],
      ['Overdue', indexed.filter(({ item }) => !item.done && item.detail < today)], ['Completed', indexed.filter(({ item }) => item.done)]] as const
  const todays = items.filter((x) => x.detail === today)
  const completed = todays.filter((x) => x.done).length
  const target = examDays(exam)
  return <>
    <PageIntro label={cards ? 'Your library' : 'Study space'} title={cards ? 'Flashcards' : 'Study planner'}
      description={cards ? 'Turn difficult concepts into quick, active recall.' : 'Make room for focused practice, revision, and rest.'} />
    {!cards && <section className="pb-panel pb-flow">
      <div className="pb-section-title"><h2><CalendarDays size={20} aria-hidden="true" /> Your next seven days</h2>{target !== null && <span className="pb-badge">{target ? `${target} days to exam` : 'Exam day'}</span>}</div>
      <div className="pb-week">{Array.from({ length: 7 }, (_, i) => {
        const date = shiftDate(today, i)
        const n = items.filter((item) => item.detail === date && !item.done).length
        return <div key={date} aria-current={i === 0 ? 'date' : undefined}><small>{new Intl.DateTimeFormat('en-PK', { weekday: 'short', timeZone: 'Asia/Karachi' }).format(Date.parse(date))}</small><strong>{Number(date.slice(8))}</strong><span aria-label={`${n} open tasks`}>{n || '—'}</span></div>
      })}</div>
      <p className="pb-helper">{todays.length ? completed === todays.length ? 'Today’s study plan is complete. Take a well-earned break or keep going at your own pace.' : `${completed} of ${todays.length} tasks complete today.` : 'No tasks scheduled for today.'}</p>
      {!!todays.length && <progress aria-label="Today’s task progress" value={completed} max={todays.length} />}
    </section>}
    {items.length > 0 && !composer && <button className="pb-button-primary" onClick={() => setComposer(true)}><Plus aria-hidden="true" /> {cards ? 'Create flashcard' : 'Add study task'}</button>}
    {!items.length && !composer && <EmptyState icon={cards ? Layers : CalendarDays} title={cards ? 'Create your first flashcard' : 'Plan your next study session'}
      description={cards ? 'Use one side for a prompt and the other for the answer you want to recall.' : 'Give a practice round or revision session a date so you know what to work on next.'}>
      <button className="pb-button-primary" onClick={() => setComposer(true)}><Plus aria-hidden="true" /> {cards ? 'Create flashcard' : 'Add study task'}</button>
    </EmptyState>}
    {composer && <form className="pb-panel pb-flow" onSubmit={async (e) => {
      e.preventDefault()
      const form = e.currentTarget
      if (await onAdd(Object.fromEntries(new FormData(form)))) setComposer(false)
    }}>
      <h2>{cards ? 'New flashcard' : 'New study task'}</h2>
      <label>{cards ? 'Front' : 'Study task'}<input className="pb-input" name="text" required maxLength={500} placeholder={cards ? 'Enter a recall prompt' : 'e.g. Review respiratory medicine'} /></label>
      {cards ? <label>Back<textarea className="pb-textarea" name="detail" required maxLength={1000} /></label> :
        <label>Due date<input className="pb-input" name="detail" type="date" required defaultValue={today} /></label>}
      <div className="pb-actions"><button className="pb-button-primary" disabled={busy}>{busy ? 'Saving…' : cards ? 'Save flashcard' : 'Save task'}</button>
        <button type="button" className="pb-button-ghost" onClick={() => setComposer(false)}>Cancel</button></div>
    </form>}
    {groups.map(([label, rows]) => !!rows.length && <section key={label} className="pb-flow pb-tool-group">
      <h2>{label}</h2>{rows.map(({ item, index }) => <article key={`${index}-${item.text}`} className="pb-panel pb-tool-row">
        <div><h3>{item.text}</h3>{cards ? <details className="pb-details"><summary>Reveal answer</summary><p>{item.detail}</p></details> : <p className="pb-helper">{item.detail}</p>}</div>
        <div className="pb-actions">
          <button className={`pb-button-ghost ${item.done ? 'is-completed' : ''}`} onClick={() => onToggle(index)} disabled={busy}><Check aria-hidden="true" /> {item.done ? 'Reopen' : cards ? 'Mark learned' : 'Complete'}</button>
          <button className="pb-icon-button" aria-label={`Remove ${item.text}`} onClick={() => onRemove(index)} disabled={busy}><Trash2 aria-hidden="true" /></button>
        </div>
      </article>)}
    </section>)}
  </>
}

export function Notebook({ progress, question, onSave, onPractice, busy }: {
  progress: Progress; question: (id: string) => Question | undefined; onSave: (id: string, value: string) => void;
  onPractice: () => void; busy: boolean;
}) {
  const notes = Object.entries(progress.notes).filter(([, str]) => str?.trim())
  return <><PageIntro label="Your library" title="Notebook" description="Keep the clinical clues and concepts you want to revisit." />
    {!notes.length && <EmptyState icon={NotebookPen} title="Build your revision notebook" description="Open an explanation and save a revision note to start your notebook."><button className="pb-button-primary" onClick={onPractice}>Open practice</button></EmptyState>}
    {notes.map(([id, value]) => <section key={id} className="pb-panel pb-flow">
      <h2>{question(id)?.topic ?? 'Saved question'}</h2>
      <p className="pb-helper">{question(id)?.stem ?? 'This question is not available in your current bank.'}</p>
      <form className="pb-flow" onSubmit={(e) => { e.preventDefault(); onSave(id, String(new FormData(e.currentTarget).get('note'))) }}>
        <label>Your note<textarea className="pb-textarea" name="note" defaultValue={value} maxLength={2000} /></label>
        <button className="pb-button-primary" disabled={busy || !question(id)}>{busy ? 'Saving…' : 'Save note'}</button>
      </form>
    </section>)}
  </>
}

export function Bookmarks({ flags, question, busy, onRemove, onPractice }: {
  flags: string[]; question: (id: string) => Question | undefined; busy: boolean; onRemove: (id: string) => void; onPractice: () => void;
}) {
  return <><PageIntro label="Your library" title="Bookmarks" description="Build a focused list of questions to revisit." />
    {!flags.length ? <EmptyState icon={Bookmark} title="Keep important questions close" description="Bookmark questions during practice or review and find them here later."><button className="pb-button-primary" onClick={onPractice}>Open practice</button></EmptyState> :
      <><button className="pb-button-primary" onClick={onPractice}>Practice bookmarks <ChevronRight aria-hidden="true" /></button>
        {flags.map((id) => {
          const q = question(id)
          return <section className="pb-panel pb-flow" key={id}><p className="pb-eyebrow">{q?.subject ?? 'Unavailable in current bank'}</p><h2>{q?.topic ?? 'Saved question'}</h2>
            {q && <><p>{q.stem}</p><button className="pb-button-ghost" onClick={() => onRemove(id)} disabled={busy}><Bookmark aria-hidden="true" /> Remove bookmark</button></>}</section>
        })}
      </>}
  </>
}

export type ForumPost = { id: string; username: string; body: string; parent: string | null }
export function Community({ posts, loading, canPost, staff, busy, onPost, onDelete }: {
  posts: ForumPost[]; loading: boolean; canPost: boolean; staff: boolean; busy: boolean;
  onPost: (body: string, parent?: string) => Promise<boolean>; onDelete: (id: string) => void;
}) {
  const [reply, setReply] = useState('')
  const composer = (parent?: string) => <form className={parent ? 'pb-flow' : 'pb-panel pb-flow'} onSubmit={async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    if (await onPost(String(new FormData(form).get('message')), parent)) { form.reset(); setReply('') }
  }}>
    <label>{parent ? 'Reply' : 'Start a discussion'}<textarea className="pb-textarea" name="message" maxLength={1200} required placeholder="Ask a study question. Keep patient details private." /></label>
    <button className="pb-button-primary" disabled={busy}>{busy ? 'Posting…' : parent ? 'Post reply' : 'Post discussion'}</button>
  </form>
  return <><PageIntro title="Community" label="Your library" description="Discuss the reasoning and learn with other final-year students." />
    {!canPost && <p className="pb-callout">You can browse discussions. Posting is included in active subscriptions.</p>}
    {canPost && composer()}
    {loading ? <StudySkeleton label="Loading discussions" /> : !posts.length ?
      <EmptyState icon={MessageSquare} title="No discussions yet" description={canPost ? 'Give classmates a topic to think through together.' : 'New student discussions will appear here.'} /> :
      posts.filter((x) => !x.parent).map((post) => <section className="pb-panel pb-flow" key={post.id}>
        <h2>{post.username}</h2><p>{post.body}</p>
        {posts.filter((x) => x.parent === post.id).map((x) => <p className="pb-thread" key={x.id}><strong>{x.username}</strong><br />{x.body}</p>)}
        <div className="pb-actions">{canPost && <button className="pb-button-ghost" onClick={() => setReply(reply === post.id ? '' : post.id)}>Reply</button>}
          {staff && <button className="pb-button-ghost" disabled={busy} onClick={() => onDelete(post.id)}>Remove post</button>}</div>
        {reply === post.id && composer(post.id)}
      </section>)}
  </>
}

export type Offer = {
  tier: string
  first: boolean
  price: number | null
  regularPrice?: number | null
  pricingLine?: string | null
  checkoutAllowed?: boolean
  blockReason?: string
  link: string
}
export function Subscription({ guest, offers, expires, plan, onRetry }: { guest: boolean; offers: Offer[] | null; expires?: string | null; plan: string; onRetry: () => void }) {
  return <>
    <PageIntro label="Membership" title="Subscription plans" description="Both monthly plans include the same published MCQs. Choose whether to add Dr Cat." />
    {!guest && <p className="pb-callout">Current access: <strong>{plan === 'demo' ? 'Limited demo' : plan === 'medai' ? 'LockinDoc + Dr Cat' : 'LockinDoc'}</strong>
      {expires && ` · ${plan === 'demo' ? 'Previous access ended' : 'Access until'} ${studyDate(Date.parse(expires))}`}. <Link href="/account/billing" className="pb-link">Billing</Link></p>}
    {offers === null ? <StudySkeleton label="Loading plans" /> : !offers.length ? <EmptyState title="Plans could not be loaded" description="Check the connection and try again." icon={CreditCard}><button className="pb-button-primary" onClick={onRetry}>Retry</button></EmptyState> :
      <div className="pb-two-col">{offers.map((offer) => <section className={`pb-panel pb-plan pb-flow ${offer.tier === 'medai' ? 'pb-card--accent' : ''}`} key={offer.tier}>
        <p className="pb-eyebrow">{offer.tier === 'medai' ? 'Practice + explanations' : 'Independent study'}</p>
        <h2>{offer.tier === 'medai' ? 'LockinDoc + Dr Cat' : 'LockinDoc'}</h2>
        <p className="pb-price">{offer.price ? `Rs. ${offer.price.toLocaleString()}` : 'Price pending'}</p>
        {offer.pricingLine && <p className="pb-helper">{offer.pricingLine}</p>}
        <p className="pb-helper">{offer.first ? 'First month introductory pricing' : 'Monthly renewal'} · Full published MCQ access{offer.tier === 'medai' ? ' and question-specific Dr Cat' : ''}.</p>
        {!offer.checkoutAllowed && offer.blockReason && <p className="pb-alert" role="status">{offer.blockReason}</p>}
        {guest ? <Link className="pb-button-primary" href="/register">Create free account</Link> : offer.price && offer.link?.startsWith('https://') ?
          <a className="pb-button-primary" href={offer.link} target="_blank" rel="noopener noreferrer">Hosted checkout <span className="sr-only">(new tab)</span></a> :
          offer.checkoutAllowed !== false && offer.price ?
            <Link className="pb-button-primary" href={`/checkout?plan=${offer.tier}`}>Subscribe</Link> :
            <span className="pb-button-primary" style={{ opacity: 0.5 }}>Checkout unavailable</span>}
      </section>)}</div>}
    <Link href="/pricing" className="pb-link">Compare what’s included <ChevronRight aria-hidden="true" /></Link>
  </>
}
