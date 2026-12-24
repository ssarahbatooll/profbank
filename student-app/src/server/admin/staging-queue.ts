import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

export type ReviewState =
  | 'queued'
  | 'in_review'
  | 'revision_requested'
  | 'held'
  | 'clinically_approved'
  | 'quarantined'

export type StagingRecord = {
  question_id: string
  module: string
  topic: string
  priority: string
  audit_flags: string
  source_needs_review: string
  live_key: string
  source_key: string
  live_answer_text: string
  option_count: string
  source_pdf: string
  source_page: string
  duplicate_stem_ids: string
  clinical_status: string
  content_sha256: string
  review_state: ReviewState
  reviewer_id: string | null
  reviewed_at: string | null
  evidence: string
  provenance: string
  published: boolean
}

export type StagingProposal = {
  question_id: string
  version: number
  action: string
  status: string
  proposed_stem: string | null
  proposed_choices: string[] | null
  proposed_key: string | null
  proposed_explanation: string | null
  proposed_reference: string | null
  expected_content_sha256: string | null
  notes: string
  auto_publish: boolean
}

function repoRoot() {
  const cwd = process.cwd()
  return cwd.endsWith(`${path.sep}student-app`) ? path.resolve(cwd, '..') : cwd
}

export function stagingDir() {
  return path.join(repoRoot(), 'editorial/private/staging-2026-12-24')
}

async function readJson<T>(name: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(stagingDir(), name), 'utf8')) as T
  } catch {
    return fallback
  }
}

export async function loadStagingQueue(): Promise<StagingRecord[]> {
  return readJson<StagingRecord[]>('queue.json', [])
}

export async function loadStagingProposals(): Promise<StagingProposal[]> {
  return readJson<StagingProposal[]>('proposals.json', [])
}

export async function loadDryRun(): Promise<Record<string, unknown> | null> {
  return readJson<Record<string, unknown> | null>('dry-run.json', null)
}

export async function stagingCounts() {
  const queue = await loadStagingQueue()
  const byPriority: Record<string, number> = {}
  const byState: Record<string, number> = {}
  const byModule: Record<string, number> = {}
  for (const row of queue) {
    byPriority[row.priority] = (byPriority[row.priority] ?? 0) + 1
    byState[row.review_state] = (byState[row.review_state] ?? 0) + 1
    byModule[row.module] = (byModule[row.module] ?? 0) + 1
  }
  return { total: queue.length, byPriority, byState, byModule }
}

export function filterStagingQueue(
  queue: StagingRecord[],
  filters: { q?: string; module?: string; priority?: string; state?: string; topic?: string },
) {
  const term = (filters.q ?? '').trim().toLowerCase()
  return queue.filter((row) => {
    if (filters.module && row.module !== filters.module) return false
    if (filters.priority && row.priority !== filters.priority) return false
    if (filters.state && row.review_state !== filters.state) return false
    if (filters.topic && row.topic !== filters.topic) return false
    if (!term) return true
    return (
      row.question_id.toLowerCase().includes(term) ||
      row.topic.toLowerCase().includes(term) ||
      row.audit_flags.toLowerCase().includes(term)
    )
  })
}

export async function updateStagingRecord(
  questionId: string,
  patch: Partial<StagingRecord>,
  event: { actor: string; action: string; reason: string },
) {
  const queue = await loadStagingQueue()
  const index = queue.findIndex((row) => row.question_id === questionId)
  if (index < 0) throw new Error('Question is not in the staging queue')
  queue[index] = { ...queue[index], ...patch, question_id: questionId }
  approvedCache = null
  await mkdir(stagingDir(), { recursive: true })
  await writeFile(path.join(stagingDir(), 'queue.json'), JSON.stringify(queue, null, 2))
  const line = JSON.stringify({
    at: new Date().toISOString(),
    question_id: questionId,
    ...event,
    patch,
  })
  const previous = await readFile(path.join(stagingDir(), 'events.jsonl'), 'utf8').catch(() => '')
  await writeFile(path.join(stagingDir(), 'events.jsonl'), previous + line + '\n')
  return queue[index]
}

export async function saveStagingProposal(proposal: StagingProposal, actor: string) {
  const proposals = await loadStagingProposals()
  const nextVersion =
    Math.max(0, ...proposals.filter((p) => p.question_id === proposal.question_id).map((p) => p.version)) + 1
  const saved = { ...proposal, version: nextVersion, auto_publish: false, status: 'proposed' }
  proposals.push(saved)
  await writeFile(path.join(stagingDir(), 'proposals.json'), JSON.stringify(proposals, null, 2))
  await updateStagingRecord(
    proposal.question_id,
    { review_state: 'in_review' },
    { actor, action: 'proposal.save', reason: proposal.notes || 'Draft proposal saved' },
  )
  return saved
}

let approvedCache: { at: number; ids: Set<string> } | null = null

export async function isClinicallyApproved(questionId: string): Promise<boolean> {
  if (!approvedCache || Date.now() - approvedCache.at > 15_000) {
    const queue = await loadStagingQueue()
    approvedCache = {
      at: Date.now(),
      ids: new Set(
        queue.filter((row) => row.review_state === 'clinically_approved').map((row) => row.question_id),
      ),
    }
  }
  return approvedCache.ids.has(questionId)
}
