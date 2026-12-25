import { requireLockinDocSessionDetailed, SessionRevokedError } from '@/server/require-session'
import { jsonSessionDenied } from '@/server/session-response'
import { listMedaiThreads, loadMedaiThread, turnsFromMessages } from '@/server/medai/history'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  try {
    const session = await requireLockinDocSessionDetailed()
    if (!session.ok) return jsonSessionDenied(session)

    const url = new URL(req.url)
    const threadId = url.searchParams.get('threadId')?.trim() || undefined
    const questionId = url.searchParams.get('questionId')?.trim() || undefined
    const general = url.searchParams.get('general') === '1'

    if (threadId || questionId || general) {
      const loaded = await loadMedaiThread(session.userId, {
        threadId,
        questionId: general ? null : questionId,
      })
      if (!loaded) {
        return NextResponse.json({ thread: null, turns: [], messages: [] }, { headers: { 'Cache-Control': 'no-store' } })
      }
      return NextResponse.json(
        {
          thread: loaded.thread,
          turns: turnsFromMessages(loaded.messages),
          messages: loaded.messages,
        },
        { headers: { 'Cache-Control': 'no-store' } },
      )
    }

    const threads = await listMedaiThreads(session.userId)
    return NextResponse.json({ threads }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    if (e instanceof SessionRevokedError) {
      return NextResponse.json({ error: e.message, code: 'SESSION_REVOKED' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Could not load Dr Cat history.' }, { status: 503 })
  }
}
