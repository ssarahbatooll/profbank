import { createSupabaseServerClient, appOrigin } from '@/server/supabase-server'
import { getEnv, supabaseConfigured } from '@/server/env'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  if (!supabaseConfigured() || !getEnv().SUPABASE_ANON_KEY) {
    return NextResponse.json({ error: 'Google sign-in is not configured.' }, { status: 503 })
  }
  const origin = appOrigin(request)
  const redirectTo = `${origin}/auth/callback`

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' },
    },
  })

  if (error || !data.url) {
    return NextResponse.redirect(`${origin}/?error=google_unavailable`)
  }

  return NextResponse.redirect(data.url)
}