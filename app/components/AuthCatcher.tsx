'use client'

import { useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { safeNextPath } from '@/lib/dare/auth-google'

/**
 * Email confirmation can land on the Site URL with ?code= or hash tokens
 * instead of /auth/callback. Finish the session and return to the start path.
 */
export default function AuthCatcher() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  useEffect(() => {
    const code = params.get('code')
    const tokenHash = params.get('token_hash')
    const type = params.get('type')
    const next = safeNextPath(params.get('next'), pathname.startsWith('/dare/') ? pathname : '/dashboard')
    const hash = typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, '')
    const hashParams = new URLSearchParams(hash)
    const accessToken = hashParams.get('access_token')
    const refreshToken = hashParams.get('refresh_token')

    if (!code && !tokenHash && !accessToken) return
    if (pathname.startsWith('/auth/callback') && code) return

    let cancelled = false

    async function finish() {
      try {
        if (code) {
          const query = new URLSearchParams({ code, next })
          window.location.replace(`/auth/callback?${query.toString()}`)
          return
        }
        const supabase = createClient()
        if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as 'signup' | 'email' | 'magiclink' | 'invite' | 'recovery' | 'email_change',
          })
          if (error) throw error
        } else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (error) throw error
        } else {
          return
        }
        if (cancelled) return
        const me = await fetch('/api/me')
        const body = me.ok ? await me.json().catch(() => ({})) : {}
        const dest = body.user?.ageConfirmed ? next : `/welcome?next=${encodeURIComponent(next)}`
        router.replace(dest)
      } catch {
        if (!cancelled) router.replace(`/login?next=${encodeURIComponent(next)}&error=confirm`)
      }
    }

    finish()
    return () => {
      cancelled = true
    }
  }, [params, pathname, router])

  return null
}
