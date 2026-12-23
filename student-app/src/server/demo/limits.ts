import type { EffectiveEntitlements } from '@/lib/demo-entitlements'
import type { Progress } from '@/lib/engine'
import { AppError } from '@/lib/engine'

export function assertDemoMutation(
  ent: EffectiveEntitlements,
  op: string,
  p: Progress,
  body: Record<string, unknown>,
) {
  if (ent.paid) return

  if (body.op === 'flag') {
    const unique = new Set(p.flags)
    const id = body.id as string
    if (id && !unique.has(id) && unique.size >= ent.bookmarkLimit) {
      throw new AppError('Demo bookmark limit reached. Upgrade to save more.')
    }
  }

  if (body.op === 'note') {
    const notes = Object.keys(p.notes).filter((k) => p.notes[k]?.trim())
    const id = body.id as string
    if (id && !p.notes[id] && notes.length >= ent.noteLimit) {
      throw new AppError('Demo note limit reached. Upgrade to save more.')
    }
  }

  if (body.op === 'cards' && !body.remove && !Number.isInteger(body.index)) {
    if (p.cards.length >= ent.flashcardLimit) {
      throw new AppError('Demo flashcard limit reached. Upgrade to save more.')
    }
  }

  if (body.op === 'tasks' && !body.remove && !Number.isInteger(body.index)) {
    if (p.tasks.length >= ent.plannerDays) {
      throw new AppError('Demo planner preview is limited to a few tasks. Upgrade for full schedule.')
    }
  }

  if (body.op === 'start') {
    const count = Math.max(1, Math.min(40, Number(body.count) || 5))
    if (count > ent.questionLimit && ent.questionAccess !== 'full') {
      throw new AppError(`Demo tests can use at most ${ent.questionLimit} questions.`)
    }
  }
}