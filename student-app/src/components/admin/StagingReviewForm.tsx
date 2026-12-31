'use client'

import { useState } from 'react'
import { InlineText, RichContent } from '@/components/study/RichContent'
import { RichFieldEditor } from './RichFieldEditor'
import type { StagingProposal, StagingRecord } from '@/server/admin/staging-queue'

type LiveItem = {
  id: string
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
  active: boolean
}

export function StagingReviewForm({
  record,
  proposal,
  live,
}: {
  record: StagingRecord
  proposal: StagingProposal | null
  live: LiveItem | null
}) {
  const [stem, setStem] = useState(proposal?.proposed_stem ?? live?.stem ?? '')
  const [choices, setChoices] = useState((proposal?.proposed_choices ?? live?.choices ?? []).join('\n'))
  const [key, setKey] = useState(proposal?.proposed_key ?? '')
  const [why, setWhy] = useState(proposal?.proposed_explanation ?? '')
  const [ref, setRef] = useState(proposal?.proposed_reference ?? '')
  const [evidence, setEvidence] = useState(record.evidence ?? '')
  const [reason, setReason] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const context = `Question: ${stem}\nChoices:\n${choices}\nCorrect key: ${key}`

  async function send(op: string, extra: Record<string, unknown> = {}) {
    setErr('')
    setMsg('')
    if (!reason.trim()) {
      setErr('Add a short reason for the audit log.')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op,
          questionId: record.question_id,
          reason: reason.trim(),
          evidence: evidence.trim(),
          ...extra,
        }),
      })
      const data = await response.json()
      if (!response.ok || data.error) {
        setErr(data.error || 'Could not save this review action.')
        return
      }
      setMsg(data.message || 'Saved to the staging queue. Live questions were not changed.')
    } catch {
      setErr('Connection interrupted. Your draft is still in this form.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pb-two-col">
      <section className="pb-panel pb-flow">
        <h2 className="pb-auth-title">Published original</h2>
        <p className="pb-helper">
          {record.question_id} · live key {record.live_key || '—'} · source key {record.source_key || '—'}
        </p>
        {live ? <RichContent source={live.stem} /> : <p>Live stem could not be loaded.</p>}
        <ol>
          {(live?.choices ?? []).map((choice, index) => (
            <li key={index}>
              {String.fromCharCode(65 + index)}. <InlineText text={choice} />
            </li>
          ))}
        </ol>
        <div className="pb-helper">Explanation: {live?.why ? <RichContent source={live.why} /> : '—'}</div>
        <p className="pb-helper">Reference: {live?.ref || '—'}</p>
        <p className="pb-helper">
          Source: {record.source_pdf || '—'} p.{record.source_page || '—'}
        </p>
        <p className="pb-helper">Flags: {record.audit_flags || 'none'}</p>
        <p className="pb-helper">Content hash: {record.content_sha256}</p>
      </section>
      <section className="pb-panel pb-flow">
        <h2 className="pb-auth-title">Proposed version</h2>
        <p className="pb-helper">
          Leave a field blank to keep it unresolved. Do not invent missing options or citations.
          Saving a proposal does not publish it.
        </p>
        {proposal?.notes && <p className="pb-helper">{proposal.notes}</p>}
        <RichFieldEditor required={false} label="Proposed stem" field="stem" rows={4} value={stem} onChange={setStem} context={context} />
        <RichFieldEditor required={false} label="Proposed choices (one per line)" field="choices" rows={5} value={choices} onChange={setChoices} context={context} />
        <label>
          Proposed key (A–E, optional until clinically decided)
          <input className="pb-input" value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
        <RichFieldEditor required={false} label="Proposed explanation" field="why" rows={8} value={why} onChange={setWhy} context={context} />
        <label>
          Proposed reference
          <input className="pb-input" value={ref} onChange={(e) => setRef(e.target.value)} />
        </label>
        <label>
          Evidence / PDF note
          <textarea className="pb-textarea" rows={2} value={evidence} onChange={(e) => setEvidence(e.target.value)} />
        </label>
        <label>
          Audit reason
          <input className="pb-input" value={reason} onChange={(e) => setReason(e.target.value)} required />
        </label>
        <div className="pb-actions">
          <button
            type="button"
            className="pb-button-primary"
            disabled={busy}
            onClick={() =>
              void send('staging_proposal', {
                proposal: {
                  proposed_stem: stem.trim() || null,
                  proposed_choices: choices
                    .split('\n')
                    .map((item) => item.trim())
                    .filter(Boolean),
                  proposed_key: key.trim() || null,
                  proposed_explanation: why.trim() || null,
                  proposed_reference: ref.trim() || null,
                  notes: reason.trim(),
                },
              })
            }
          >
            Save proposal
          </button>
          <button type="button" className="pb-button-ghost" disabled={busy} onClick={() => void send('staging_revision')}>
            Request revision
          </button>
          <button type="button" className="pb-button-ghost" disabled={busy} onClick={() => void send('staging_hold')}>
            Hold
          </button>
          <button type="button" className="pb-button-ghost" disabled={busy} onClick={() => void send('staging_quarantine')}>
            Quarantine in staging
          </button>
          <button type="button" className="pb-button-primary" disabled={busy} onClick={() => void send('staging_approve')}>
            Record clinical approval
          </button>
        </div>
        {err && (
          <p className="pb-alert" role="alert">
            {err}
          </p>
        )}
        {msg && (
          <p className="pb-helper" role="status">
            {msg}
          </p>
        )}
      </section>
    </div>
  )
}
