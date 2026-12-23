import { redirect } from 'next/navigation'
import { AuthCompleteClient } from '@/components/auth/AuthCompleteClient'
import {
  ensurePbUserAfterOAuth,
  loadPbProfile,
  redirectAfterAuth,
} from '@/server/auth-finalize'
import { createSupabaseServerClient } from '@/server/supabase-server'

type Props = { searchParams: Promise<{ next?: string }> }

export default async function AuthCompletePage({ searchParams }: Props) {
  const params = await searchParams
  const supabase = await createSupabaseServerClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session?.user) {
    redirect('/?error=session')
  }

  let profile = await loadPbProfile(session.user.id)
  if (!profile) {
    profile = await ensurePbUserAfterOAuth(session.user.id, session.user.email)
  }
  if (!profile) {
    redirect('/verify-account?status=error&message=profile')
  }

  let redirectTo = redirectAfterAuth(profile)
  const next = params.next
  if (next && next.startsWith('/') && profile.profile_complete !== false) {
    redirectTo = next
  }

  const isGoogle =
    session.user.app_metadata?.provider === 'google' ||
    (session.user.identities ?? []).some((i) => i.provider === 'google')

  return (
    <AuthCompleteClient
      accessToken={session.access_token}
      redirectTo={redirectTo}
      welcomeNew={profile.profile_complete === false || !profile.demo_onboarded}
      google={isGoogle}
    />
  )
}