'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Sparkles, Save } from 'lucide-react'
import { ADMIN_MODULES, bankTopicForSelection, selectionValid, topicGroupsForSubject } from '@/lib/admin-topics'
import { plainInline } from '@/lib/rich-content'
import { RichFieldEditor } from './RichFieldEditor'

export function AddQuestionForm() {
  const [subject, setSubject] = useState(ADMIN_MODULES[0] ?? 'Medicine I')
  const [mainTopic, setMainTopic] = useState(() => topicGroupsForSubject(ADMIN_MODULES[0] ?? 'Medicine I')[0]?.topic ?? '')
  const [subtopic, setSubtopic] = useState(() => topicGroupsForSubject(ADMIN_MODULES[0] ?? 'Medicine I')[0]?.subtopics[0] ?? '')
  const [brief, setBrief] = useState('')
  const [stem, setStem] = useState('')
  const [choices, setChoices] = useState('')
  const [answer, setAnswer] = useState(0)
  const [why, setWhy] = useState('')
  const [ref, setRef] = useState('Pending clinical review')
  const [active, setActive] = useState(true)
  const [demo, setDemo] = useState(false)
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')
  const groups = useMemo(() => topicGroupsForSubject(subject), [subject])
  const current = groups.find((group) => group.topic === mainTopic) ?? groups[0]
  const options = choices.split('\n').map((line) => line.trim()).filter(Boolean)
  const bankTopic = bankTopicForSelection(subject, current?.topic ?? mainTopic, subtopic)
  const placementOk = selectionValid(subject, current?.topic ?? mainTopic, subtopic || (current?.subtopics[0] ?? ''))
  const context = `Module: ${subject}\nTopic: ${bankTopic}\nQuestion: ${stem}\nChoices:\n${choices}\nCorrect choice: ${options[answer] ?? ''}`

  function resetTopics(nextSubject: string) {
    const nextGroups = topicGroupsForSubject(nextSubject)
    const first = nextGroups[0]
    setMainTopic(first?.topic ?? '')
    setSubtopic(first?.subtopics[0] ?? '')
  }

  async function draft(mode: 'full' | 'explanation') {
    setErr('')
    setMsg('')
    if (!placementOk) {
      setErr('Choose a module, topic, and subtopic.')
      return
    }
    if (mode === 'explanation' && (!stem.trim() || options.length < 3)) {
      setErr('Write the stem and at least three choices before asking for an explanation.')
      return
    }
    setBusy(mode === 'full' ? 'draft' : 'explain')
    try {
      const r = await fetch('/api/admin/draft-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          topic: bankTopic,
          brief,
          mode,
          stem,
          choices: options,
          answer,
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || d.error) throw new Error(d.error || 'Could not draft with Dr Cat.')
      if (mode === 'full' && d.draft) {
        setStem(d.draft.stem)
        setChoices((d.draft.choices as string[]).join('\n'))
        setAnswer(d.draft.answer)
        setWhy(d.draft.why)
        setRef(d.draft.ref)
        setMsg('Dr Cat filled the question. Review everything before publishing.')
      } else if (mode === 'explanation') {
        setWhy(d.why)
        setRef(d.ref)
        setMsg('Dr Cat wrote an explanation. Check the clinical meaning before publishing.')
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not draft with Dr Cat.')
    } finally { setBusy('') }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setMsg('')
    if (!placementOk) {
      setErr('Choose a module, topic, and subtopic.')
      return
    }
    if (options.length < 3) {
      setErr('Enter at least three choices (one per line).')
      return
    }
    if (!reason.trim()) {
      setErr('Add a short reason for the audit log.')
      return
    }
    if (answer >= options.length) {
      setErr('Choose the correct option from the current answer list.')
      return
    }
    setBusy('save')
    try {
      const r = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op: 'create_question',
          subject,
          mainTopic: current?.topic ?? mainTopic,
          subtopic: subtopic || current?.subtopics[0] || '',
          reason: reason.trim(),
          patch: { stem, choices: options, answer, why, ref, active, demo },
        }),
      })
      const d = await r.json()
      if (!r.ok || d.error) throw new Error(d.error || 'Could not save this question.')
      window.location.assign(`/admin/questions/${encodeURIComponent(d.itemId)}`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save this question.')
      setBusy('')
    }
  }

  return (
    <form onSubmit={save} className="pb-panel pb-flow">
      <section className="pb-flow">
        <h2 className="pb-auth-title">Place in the bank</h2>
        <label>Module
          <select className="pb-select" value={subject} onChange={(e) => { setSubject(e.target.value); resetTopics(e.target.value) }}>
            {ADMIN_MODULES.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label>Topic
          <select className="pb-select" value={current?.topic ?? mainTopic} onChange={(e) => {
            const topic = e.target.value
            setMainTopic(topic)
            const group = groups.find((row) => row.topic === topic)
            setSubtopic(group?.subtopics[0] ?? '')
          }}>
            {groups.map((group) => <option key={group.topic} value={group.topic}>{group.topic}</option>)}
          </select>
        </label>
        {!!current?.subtopics.length && <label>Subtopic
          <select className="pb-select" value={subtopic || current.subtopics[0]} onChange={(e) => setSubtopic(e.target.value)}>
            {current.subtopics.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>}
        <p className="pb-helper">Students will see this under <strong>{subject}</strong> · <strong>{bankTopic}</strong>.</p>
        <label>Focus for Dr Cat (optional)
          <textarea className="pb-textarea" rows={3} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="e.g. Acute asthma in ER, initial treatment clue" />
        </label>
        <div className="pb-actions">
          <button type="button" className="pb-button-primary" disabled={!!busy} onClick={() => void draft('full')}>
            <Sparkles aria-hidden="true" /> {busy === 'draft' ? 'Drafting…' : 'Draft question with Dr Cat'}
          </button>
          <button type="button" className="pb-button-ghost" disabled={!!busy} onClick={() => void draft('explanation')}>
            <Sparkles aria-hidden="true" /> {busy === 'explain' ? 'Writing…' : 'Write explanation with Dr Cat'}
          </button>
        </div>
      </section>
      <RichFieldEditor label="Question stem" field="stem" rows={5} value={stem} onChange={setStem} context={context} />
      <RichFieldEditor label="Choices (one per line)" field="choices" rows={5} value={choices} onChange={setChoices} context={context} />
      <label>Correct option
        <select className="pb-select" value={answer < options.length ? String(answer) : ''} required onChange={(e) => setAnswer(Number(e.target.value))}>
          <option value="" disabled>Select the correct option</option>
          {options.map((text, i) => <option value={i} key={i}>{String.fromCharCode(65 + i)}. {plainInline(text)}</option>)}
        </select>
      </label>
      <RichFieldEditor label="Explanation" field="why" rows={8} value={why} onChange={setWhy} context={context} />
      <label>Reference<input className="pb-input" value={ref} onChange={(e) => setRef(e.target.value)} required /></label>
      <label className="pb-label" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Publish immediately
      </label>
      <label className="pb-label" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
        Demo pool eligible
      </label>
      <label>Audit reason
        <input className="pb-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. New topic review question" required />
      </label>
      <div className="pb-actions">
        <button type="submit" className="pb-button-primary" disabled={!!busy}>
          <Save aria-hidden="true" />{busy === 'save' ? 'Saving…' : 'Add question'}
        </button>
        <Link href="/admin/questions" className="pb-button-ghost">Back to question bank</Link>
      </div>
      {err && <p className="pb-alert" role="alert">{err}</p>}
      {msg && <p className="pb-helper" role="status">{msg}</p>}
    </form>
  )
}