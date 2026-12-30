import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { afterGoogleLogin } from '@/lib/dare/auth-google'
import { getRepo } from '@/lib/dare/runtime'
import { applySignupMeta, blankProfile } from '@/lib/dare/signup-profile'
import { supabaseBrowserConfig } from '@/lib/supabase'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type')
  const next = url.searchParams.get('next')
  if (!code && !tokenHash) {
    return NextResponse.redirect(new URL('/login?error=confirm', url.origin))
  }
  const jar = await cookies()
  const pending: { name: string; value: string; options?: Parameters<NextResponse['cookies']['set']>[2] }[] = []
  const { url: supabaseUrl, anonKey: supabaseAnonKey } = supabaseBrowserConfig()
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return jar.getAll()
      },
      setAll(cookiesToSet) {
        pending.length = 0
        for (const cookie of cookiesToSet) {
          pending.push(cookie)
          jar.set(cookie.name, cookie.value, cookie.options)
        }
      },
    },
  })

  let user = null as { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null
  if (code) {
    const exchanged = await supabase.auth.exchangeCodeForSession(code)
    if (exchanged.error || !exchanged.data.user) {
      return NextResponse.redirect(new URL('/login?error=confirm', url.origin))
    }
    user = exchanged.data.user
  } else if (tokenHash && type) {
    const verified = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as 'signup' | 'email' | 'magiclink' | 'invite' | 'recovery' | 'email_change',
    })
    if (verified.error || !verified.data.user) {
      return NextResponse.redirect(new URL('/login?error=confirm', url.origin))
    }
    user = verified.data.user
  }
  if (!user) {
    return NextResponse.redirect(new URL('/login?error=confirm', url.origin))
  }

  const email = user.email ?? ''
  const repo = getRepo()
  const existing = await repo.getUser(user.id)
  const profile = applySignupMeta(
    existing ?? blankProfile({ id: user.id, email, meta: user.user_metadata }),
    user.user_metadata,
    email,
  )
  const saved = await repo.upsertUser(profile)
  const dest = afterGoogleLogin({ ageConfirmed: saved.ageConfirmed, next })
  const redirect = NextResponse.redirect(new URL(dest, url.origin))
  for (const cookie of pending) {
    redirect.cookies.set(cookie.name, cookie.value, cookie.options)
  }
  return redirect
}
