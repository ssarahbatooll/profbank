import { NextResponse } from 'next/server'
import { EXPLANATION_IMAGE_NAME } from '@/lib/rich-content'
import { getAdminContext } from '@/server/admin/context'
import { hasPermission } from '@/server/admin/permissions'
import { assertCommunityImage, downloadCommunityImage, uploadExplanationImage } from '@/server/community-media'
import { requireLockinDocSessionDetailed } from '@/server/require-session'
import { isSameOriginMutation } from '@/server/same-origin-request'
import { jsonSessionDenied } from '@/server/session-response'

export async function GET(req: Request) {
  const session = await requireLockinDocSessionDetailed()
  if (!session.ok) return jsonSessionDenied(session)
  const name = new URL(req.url).searchParams.get('name') ?? ''
  const file = EXPLANATION_IMAGE_NAME.test(name) ? await downloadCommunityImage(`explanations/${name}`) : null
  if (!file) return NextResponse.json({ error: 'Picture not found.' }, { status: 404 })
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: { 'Content-Type': file.contentType, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  })
}

export async function POST(req: Request) {
  try {
    if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const ctx = await getAdminContext()
    if (!ctx || !hasPermission(ctx.user.role, 'academics.questions')) {
      return NextResponse.json({ error: 'Only an admin can add explanation pictures.' }, { status: 403 })
    }
    const file = (await req.formData()).get('image')
    if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a picture to add.' }, { status: 400 })
    assertCommunityImage(file)
    const name = await uploadExplanationImage(Buffer.from(await file.arrayBuffer()), file.type)
    return NextResponse.json({ ok: true, name })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not save that picture.' }, { status: 400 })
  }
}
