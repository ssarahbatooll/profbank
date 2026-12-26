import { isCommunityAdminEmail } from '@/server/private-access'
import { requireLockinDocSessionDetailed } from '@/server/require-session'
import { jsonSessionDenied } from '@/server/session-response'
import { loadStudyUser } from '@/server/study'
import { assertCommunityImage, uploadCommunityImage } from '@/server/community-media'
import { isSameOriginMutation } from '@/server/same-origin-request'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    if (!isSameOriginMutation(req)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const session = await requireLockinDocSessionDetailed()
    if (!session.ok) return jsonSessionDenied(session)
    const user = await loadStudyUser(session.userId)
    if (!user || user.blocked || !isCommunityAdminEmail(user.email)) {
      return NextResponse.json({ error: 'Only the community admin can add a picture.' }, { status: 403 })
    }
    const form = await req.formData()
    const file = form.get('image')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Choose a picture to add.' }, { status: 400 })
    }
    assertCommunityImage(file)
    const bytes = Buffer.from(await file.arrayBuffer())
    const imagePath = await uploadCommunityImage(user.id, bytes, file.type)
    return NextResponse.json({ ok: true, imagePath })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Could not save that picture.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
