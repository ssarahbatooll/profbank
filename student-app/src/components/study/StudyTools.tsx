'use client'

import { Bookmark, CalendarDays, Check, ChevronRight, CreditCard, ImagePlus, Layers, MessageSquare, NotebookPen, Pin, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Progress, StudyItem } from '@/lib/engine'
import { shiftDate, studyDate } from '@/lib/study-insights'
import type { Question } from './Practice'
import { COMMUNITY_POST_LIMIT, plainInline, plainText } from '@/lib/rich-content'
import { ZoomableImage } from './ZoomableImage'
import { EmptyState, PageIntro, StudySkeleton } from './StudyDesign'

export function StudyList({ kind, items, exam, busy, onAdd, onToggle, onRemove, onReschedule }: {
  kind: 'tasks' | 'cards'; items: StudyItem[]; exam?: string; busy: boolean;
  onAdd: (data: Record<string, unknown>) => Promise<boolean>; onToggle: (index: number) => void; onRemove: (index: number) => void; onReschedule?: (index: number, detail: string) => void;
}) {
  const cards = kind === 'cards'
  const [composer, setComposer] = useState(false)
  const [revealed, setRevealed] = useState<number[]>([])
  const [taskDate, setTaskDate] = useState('')
  const today = studyDate()
  const tomorrow = shiftDate(today, 1)
  const indexed = items.map((item, index) => ({ item, index }))
  const groups = cards ? [['Ready to review', indexed.filter(({ item }) => !item.done)], ['Learned', indexed.filter(({ item }) => item.done)]] as const :
    [['Today', indexed.filter(({ item }) => !item.done && item.detail === today)], ['Upcoming', indexed.filter(({ item }) => !item.done && item.detail > today)],
      ['Overdue', indexed.filter(({ item }) => !item.done && item.detail < today)], ['Completed', indexed.filter(({ item }) => item.done)]] as const
  return <><PageIntro label="Your library" title={cards ? 'Flashcards' : 'Study planner'} description={cards ? 'Practise active recall. Mark a card learned when you can explain the answer without looking.' : 'Give each study task a realistic date. Keep today focused and manageable.'} />
    <section className="pb-panel pb-flow"><h2>{cards ? 'Create a flashcard' : 'Plan your next study task'}</h2>
      {!composer ? <button className="pb-button-primary" onClick={() => setComposer(true)}><Plus aria-hidden="true" /> {cards ? 'New flashcard' : 'Add study task'}</button> :
        <form className="pb-flow" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const data = new FormData(form); if (await onAdd({ text: data.get('title'), detail: data.get('detail') })) { form.reset(); setComposer(false) } }}>
          <label>{cards ? 'Question or cue' : 'Study task'}<input className="pb-input" name="title" required maxLength={cards ? 500 : 160} /></label>
          <label>{cards ? 'Answer' : 'Study date'}{cards ? <textarea className="pb-textarea" name="detail" required maxLength={2000} /> : <input className="pb-input" name="detail" type="date" min={today} value={taskDate || today} onChange={(event) => setTaskDate(event.target.value)} required />}</label>
          {!cards && <div className="pb-actions"><button type="button" className="pb-button-ghost" onClick={() => setTaskDate(today)}>Today</button><button type="button" className="pb-button-ghost" onClick={() => setTaskDate(tomorrow)}>Tomorrow</button></div>}
          <div className="pb-actions"><button className="pb-button-primary" disabled={busy}>{busy ? 'Saving…' : cards ? 'Save flashcard' : 'Add to planner'}</button><button type="button" className="pb-button-ghost" onClick={() => setComposer(false)}>Cancel</button></div>
        </form>}
    </section>
    {!items.length ? <EmptyState icon={cards ? Layers : CalendarDays} title={cards ? 'Build your first flashcard' : 'Make room for focused study'} description={cards ? 'Turn a fact you want to remember into a question and answer.' : 'Add a topic and choose when you plan to study it.'} /> :
      <div className={cards ? 'pb-two-col' : 'pb-flow'}>{groups.map(([label, rows]) => rows.length > 0 && <section className="pb-flow pb-tool-group" key={label}><h2>{label} <span className="pb-helper">({rows.length})</span></h2>{rows.map(({ item, index }) => <article className="pb-panel pb-flow" key={index}>
        <div className="pb-tool-row"><h3>{item.text}</h3><button className="pb-icon-button" aria-label={`Remove ${item.text}`} disabled={busy} onClick={() => onRemove(index)}><Trash2 aria-hidden="true" /></button></div>
        {cards ? <details onToggle={(event) => { if ((event.currentTarget as HTMLDetailsElement).open) setRevealed((current) => current.includes(index) ? current : [...current, index]) }}><summary>Reveal answer</summary><p>{item.detail}</p></details> : <><p className="pb-helper">{studyDate(Date.parse(item.detail + 'T12:00:00'))}{!item.done && item.detail < today ? ' · Due date passed' : ''}</p>{!item.done && onReschedule && <label>Reschedule<input className="pb-input" type="date" min={today} value={item.detail} onChange={(event) => onReschedule(index, event.target.value)} /></label>}</>}
        {cards && !item.done ? <div className="pb-actions">
          <button className="pb-button-ghost" disabled={busy || !revealed.includes(index)} onClick={() => onToggle(index)}>Again</button>
          <button className="pb-button-ghost" disabled={busy || !revealed.includes(index)} onClick={() => onToggle(index)}>Hard</button>
          <button className="pb-button-ghost" disabled={busy || !revealed.includes(index)} onClick={() => onToggle(index)}><Check aria-hidden="true" /> Good</button>
        </div> : <button className="pb-button-ghost" disabled={busy} onClick={() => onToggle(index)}>{item.done ? 'Mark as unfinished' : <><Check aria-hidden="true" /> Mark complete</>}</button>}
      </article>)}</section>)}</div>}
  </>
}

export function Notebook({ progress, question, busy, onSave, onPractice }: {
  progress: Progress; question: (id: string) => Question | undefined; busy: boolean;
  onSave: (id: string, text: string) => Promise<boolean>; onPractice: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const notes = Object.entries(progress.notes)
  return <><PageIntro label="Your library" title="Notebook" description="Keep the distinctions, explanations, and reminders that help you reason." />
    {!notes.length ? <EmptyState icon={NotebookPen} title="Your notebook is ready" description="Open a question and save a note. It will stay here for your next revision."><button className="pb-button-primary" onClick={onPractice}>Start practicing</button></EmptyState> :
      notes.map(([id, text]) => {
        const q = question(id)
        return <section className="pb-panel pb-flow" key={id}><p className="pb-eyebrow">{q?.subject ?? 'Saved question'}{q?.topic ? ` · ${q.topic}` : ''}</p><h2>{q ? plainText(q.stem) : 'Question unavailable in the current bank'}</h2>
          {editing === id ? <form className="pb-flow" onSubmit={async (e) => { e.preventDefault(); const data = new FormData(e.currentTarget); const next = String(data.get('note') || ''); const mode = String(data.get('mode') || 'replace'); if (await onSave(id, mode === 'append' ? `${text}\n\n${next}`.slice(0, 2000) : next)) setEditing(null) }}><label>Your note<textarea className="pb-textarea" name="note" defaultValue={text} maxLength={2000} required /></label><div className="pb-actions"><button className="pb-button-primary" name="mode" value="replace" disabled={busy}>Replace note</button><button className="pb-button-ghost" name="mode" value="append" disabled={busy}>Append to note</button><button className="pb-button-ghost" type="button" onClick={() => setEditing(null)}>Cancel</button></div></form> : <><div className="pb-note-preview"><Markdown remarkPlugins={[remarkGfm]}>{text}</Markdown></div><details><summary>Original note text</summary><p>{text}</p></details><button className="pb-button-ghost" onClick={() => setEditing(id)}>Edit note</button></>}
        </section>
      })}
  </>
}

export function Bookmarks({ flags, question, busy, loading, onRemove, onPractice }: {
  flags: string[]; question: (id: string) => Question | undefined; busy: boolean; loading?: boolean;
  onRemove: (id: string) => void; onPractice: () => void;
}) {
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('All')
  const [removed, setRemoved] = useState<string | null>(null)
  useEffect(() => {
    const saved = sessionStorage.getItem('pb-bookmark-scroll')
    if (saved) window.scrollTo(0, Number(saved) || 0)
    const remember = () => sessionStorage.setItem('pb-bookmark-scroll', String(window.scrollY))
    window.addEventListener('scroll', remember, { passive: true })
    return () => window.removeEventListener('scroll', remember)
  }, [])
  const subjects = ['All', ...new Set(flags.map((id) => question(id)?.subject).filter(Boolean) as string[])]
  const visible = flags.filter((id) => {
    const q = question(id)
    if (subject !== 'All' && q?.subject !== subject) return false
    const haystack = `${q?.stem ?? ''} ${q?.topic ?? ''} ${q?.subject ?? ''}`.toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })
  return <><PageIntro label="Your library" title="Bookmarks" description="Keep questions you want to revisit. Removing a bookmark does not erase your practice history." />
    {loading ? <StudySkeleton /> : !flags.length ? <EmptyState icon={Bookmark} title="Save a question for later" description="Use the bookmark button while practicing to collect questions here."><button className="pb-button-primary" onClick={onPractice}>Start practicing</button></EmptyState> :
      <><button className="pb-button-primary" onClick={onPractice}>Practice bookmarks <ChevronRight aria-hidden="true" /></button>
        <label>Search bookmarks<input className="pb-input" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label>Subject<select className="pb-select" value={subject} onChange={(event) => setSubject(event.target.value)}>{subjects.map((name) => <option key={name}>{name}</option>)}</select></label>
        {removed && <p className="pb-callout">Bookmark removed. <button type="button" className="pb-button-ghost" onClick={() => { onRemove(removed); setRemoved(null) }}>Undo</button></p>}
        {visible.map((id) => {
          const q = question(id)
          return <section className="pb-panel pb-flow" key={id}><p className="pb-eyebrow">{q?.subject ?? 'Unavailable in current bank'}</p><h2>{q?.topic ?? 'Saved question'}</h2>
            {q ? <><p>{plainText(q.stem)}</p><button className="pb-button-ghost" onClick={() => { onRemove(id); setRemoved(id) }} disabled={busy}><Bookmark aria-hidden="true" /> Remove bookmark</button></> : <p className="pb-helper">Loading this saved question…</p>}</section>
        })}
      </>}
  </>
}

export type ForumPost = {
  id: string
  username: string
  body: string
  parent: string | null
  pinned?: boolean
  image_path?: string | null
  created?: string
  mine?: boolean
}

function CommunityPicture({ post }: { post: ForumPost }) {
  if (!post.image_path) return null
  return <ZoomableImage className="pb-community-image" src={`/api/community/image?id=${encodeURIComponent(post.id)}`} alt={`Picture posted by ${post.username}`} />
}

export function Community({ posts, loading, canPost, staff, communityAdmin, busy, onPost, onDelete, onPin }: {
  posts: ForumPost[]; loading: boolean; canPost: boolean; staff: boolean; communityAdmin: boolean; busy: boolean;
  onPost: (body: string, parent?: string, imagePath?: string) => Promise<boolean>; onDelete: (id: string) => void;
  onPin: (id: string, pinned: boolean) => void;
}) {
  const [reply, setReply] = useState('')
  const [pictureName, setPictureName] = useState('')
  const [pictureError, setPictureError] = useState('')
  const threads = posts.filter((x) => !x.parent).slice().sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
  const composer = (parent?: string) => <form className={parent ? 'pb-flow' : 'pb-panel pb-flow'} onSubmit={async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setPictureError('')
    let imagePath = ''
    const file = data.get('image')
    if (communityAdmin && file instanceof File && file.size) {
      const upload = new FormData()
      upload.set('image', file)
      const response = await fetch('/api/community/upload', { method: 'POST', credentials: 'include', body: upload })
      const payload = await response.json().catch(() => ({})) as { imagePath?: string; error?: string }
      if (!response.ok || !payload.imagePath) {
        setPictureError(payload.error || 'Could not save that picture.')
        return
      }
      imagePath = payload.imagePath
    }
    if (await onPost(String(data.get('message') ?? ''), parent, imagePath || undefined)) {
      form.reset()
      setReply('')
      setPictureName('')
    }
  }}>
    <label>{parent ? 'Reply' : 'Start a discussion'}<textarea className="pb-textarea" name="message" maxLength={COMMUNITY_POST_LIMIT} required={!communityAdmin} placeholder="Ask a study question. Keep patient details private." /></label>
    {communityAdmin && <label className="pb-community-upload">{pictureName || 'Add a picture'}<input className="sr-only" type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setPictureName(e.currentTarget.files?.[0]?.name ?? '')} /><ImagePlus aria-hidden="true" /></label>}
    <button className="pb-button-primary" disabled={busy}>{busy ? 'Posting…' : parent ? 'Post reply' : 'Post discussion'}</button>
    {pictureError && <p className="pb-alert" role="alert">{pictureError}</p>}
  </form>
  return <><PageIntro title="Community" label="Your library" description="Discuss the reasoning and learn with other final-year students." />
    {canPost && composer()}
    {loading ? <StudySkeleton label="Loading discussions" /> : !posts.length ?
      <EmptyState icon={MessageSquare} title="No discussions yet" description={canPost ? 'Give classmates a topic to think through together.' : 'New student discussions will appear here.'} /> :
      threads.map((post) => <section className={`pb-panel pb-flow${post.pinned ? ' pb-community-pinned' : ''}`} key={post.id}>
        {post.pinned && <p className="pb-eyebrow"><Pin aria-hidden="true" /> Pinned</p>}
        <h2>{post.username}</h2>
        {post.body && <p className="pb-community-body">{post.body}</p>}
        <CommunityPicture post={post} />
        {posts.filter((x) => x.parent === post.id).map((x) => <div className="pb-thread" key={x.id}><strong>{x.username}</strong>{x.body && <p className="pb-community-body">{x.body}</p>}<CommunityPicture post={x} />{(staff || x.mine) && <button type="button" className="pb-button-ghost" disabled={busy} onClick={() => onDelete(x.id)}><Trash2 aria-hidden="true" /> Delete reply</button>}</div>)}
        <div className="pb-actions">{canPost && <button className="pb-button-ghost" onClick={() => setReply(reply === post.id ? '' : post.id)}>Reply</button>}
          {communityAdmin && <button className="pb-button-ghost" disabled={busy} onClick={() => onPin(post.id, !post.pinned)}>{post.pinned ? 'Unpin thread' : 'Pin thread'}</button>}
          {(staff || post.mine) && <button className="pb-button-ghost" disabled={busy} onClick={() => onDelete(post.id)}><Trash2 aria-hidden="true" /> Delete post</button>}</div>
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
