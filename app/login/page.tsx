'use client'

import { useState, FormEvent, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import GoogleButton from '@/app/components/GoogleButton'
import Wordmark from '@/app/components/Wordmark'
import { safeNextPath, welcomePath } from '@/lib/dare/auth-google'
import { flushPendingProfile } from '@/lib/dare/pending-profile'
import { profileIncomplete } from '@/lib/dare/profile'

function inviteBounty(next: string) {
  return next.includes('/dare/') && next.includes('/invite')
}

function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const confirmError = params.get('error') === 'confirm'

  async function continueAfterSignIn() {
    await flushPendingProfile().catch(() => false)
    const me = await fetch('/api/me')
    if (me.ok) {
      const body = await me.json()
      if (profileIncomplete(body.user ?? {})) {
        router.push(welcomePath(next))
        return
      }
    }
    router.push(next)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    await continueAfterSignIn()
  }

  return (
    <main className="dare-page px-5 py-8">
      <div className="w-full max-w-sm mx-auto">
        <Wordmark />
        {inviteBounty(next) && (
          <p className="dare-card mt-5 p-3 text-sm">Sign in to accept this dare · Doer pays CHF 0</p>
        )}
        <h1 className="dare-page-h1 mt-6 mb-6">Welcome back.</h1>
        <GoogleButton next={next} />
        <p className="text-sm dare-muted mb-4">or use email</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="login-email" className="block mb-1.5 text-sm font-semibold">Email</label>
            <input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" className="dare-input" />
          </div>
          <div>
            <label htmlFor="login-password" className="block mb-1.5 text-sm font-semibold">Password</label>
            <input id="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Your password" className="dare-input" />
          </div>
          {notice && <p className="text-sm dare-ok" role="status">{notice}</p>}
          {confirmError && <p className="text-sm dare-error" role="alert">The confirmation link did not sign you in. Request a new email or sign in if you already confirmed.</p>}
          {error && <p className="text-sm dare-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="dare-btn w-full">{loading ? 'Signing in...' : 'Sign in'}</button>
          <button
            type="button"
            onClick={async () => {
              setError('')
              setNotice('')
              if (!email) { setError('Enter your email for a magic link.'); return }
              const supabase = createClient()
              const { error: otpError } = await supabase.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
              })
              if (otpError) setError(otpError.message)
              else setNotice('Check your email for a sign-in link.')
            }}
            className="dare-btn-ghost w-full"
          >
            Email me a magic link
          </button>
        </form>
        <p className="mt-5 text-sm dare-muted">
          Don&apos;t have an account?{' '}
          <Link href={`/signup?next=${encodeURIComponent(next)}`} className="dare-link">Sign up</Link>
        </p>
      </div>
    </main>
  )
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>
}
