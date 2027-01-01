import { NextResponse } from 'next/server'
import { parseExplanationDraft, parseQuestionDraft } from '@/lib/admin-question-draft'
import { getAdminContext } from '@/server/admin/context'
import { draftAdminQuestion } from '@/server/medai/run'
import { isSameOriginMutation } from '@/server/same-origin-request'

export const maxDuration = 60

export async function POST(req: Request) {
  try {
    if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const ctx = await getAdminContext()
    if (!ctx || ctx.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only a superadmin can draft questions.' }, { status: 403 })
    }
    const body = (await req.json()) as {
      subject?: unknown
      topic?: unknown
      brief?: unknown
      mode?: unknown
      stem?: unknown
      choices?: unknown
      answer?: unknown
    }
    const subject = String(body.subject ?? '').trim()
    const topic = String(body.topic ?? '').trim()
    if (!subject || !topic) return NextResponse.json({ error: 'Choose a module and topic first.' }, { status: 400 })
    const mode = body.mode === 'explanation' ? 'explanation' : 'full'
    const choices = Array.isArray(body.choices) ? body.choices.map(String) : undefined
    const reply = await draftAdminQuestion(ctx.user.id, {
      subject,
      topic,
      brief: String(body.brief ?? ''),
      mode,
      stem: String(body.stem ?? ''),
      choices,
      answer: typeof body.answer === 'number' ? body.answer : Number(body.answer),
    })
    if (mode === 'explanation') {
      const parsed = parseExplanationDraft(reply)
      if (!parsed) return NextResponse.json({ error: 'Could not read the explanation draft. Try again.' }, { status: 400 })
      return NextResponse.json(parsed)
    }
    const draft = parseQuestionDraft(reply)
    if (!draft) return NextResponse.json({ error: 'Could not read the question draft. Try again.' }, { status: 400 })
    return NextResponse.json({ draft })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not draft a question.' }, { status: 400 })
  }
}