import { requireLockinDocSessionDetailed } from '@/server/require-session'
import { jsonSessionDenied } from '@/server/session-response'
import { downloadCommunityImage } from '@/server/community-media'
import { getEnv } from '@/server/env'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const session = await requireLockinDocSessionDetailed()
  if (!session.ok) return jsonSessionDenied(session)
  const id = new URL(req.url).searchParams.get('id')?.trim() ?? ''
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'Picture not found.' }, { status: 404 })
  }
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_posts?id=eq.${encodeURIComponent(id)}&select=image_path&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!r.ok) return NextResponse.json({ error: 'Picture not found.' }, { status: 404 })
  const rows = (await r.json()) as { image_path?: string | null }[]
  const path = rows[0]?.image_path
  if (!path) return NextResponse.json({ error: 'Picture not found.' }, { status: 404 })
  const file = await downloadCommunityImage(path)
  if (!file) return NextResponse.json({ error: 'Picture not found.' }, { status: 404 })
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'private, max-age=3600',
    },
  })
}
