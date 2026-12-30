import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { afterAuthLogin, safeNextPath } from '@/lib/dare/auth-google'
import { applySignupProfile, blankUser, profileNeedsSave } from '@/lib/dare/profile'
import { getRepo } from '@/lib/dare/runtime'
import { supabaseBrowserConfig } from '@/lib/supabase'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const next = safeNextPath(url.searchParams.get('next'))
  if (!code) {
    return NextResponse.redirect(new URL(`/login?error=confirm&next=${encodeURIComponent(next)}`, url.origin))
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
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) {
    return NextResponse.redirect(new URL(`/login?error=confirm&next=${encodeURIComponent(next)}`, url.origin))
  }
  const repo = getRepo()
  const existing = await repo.getUser(data.user.id)
  const source = {
    id: data.user.id,
    email: data.user.email ?? '',
    user_metadata: (data.user.user_metadata ?? null) as Record<string, unknown> | null,
  }
  const profile = applySignupProfile(existing ?? blankUser(source), source)
  if (profileNeedsSave(existing, profile)) {
    await repo.upsertUser(profile)
  }
  const dest = afterAuthLogin({ ageConfirmed: profile.ageConfirmed, next })
  const redirect = NextResponse.redirect(new URL(dest, url.origin))
  for (const cookie of pending) {
    redirect.cookies.set(cookie.name, cookie.value, cookie.options)
  }
  return redirect
}
