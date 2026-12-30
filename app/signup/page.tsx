'use client'

import { useState, FormEvent, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import GoogleButton from '@/app/components/GoogleButton'
import Wordmark from '@/app/components/Wordmark'
import { safeNextPath } from '@/lib/dare/auth-google'
import { signupAuthMetadata } from '@/lib/dare/signup-profile'

function inviteBounty(next: string) {
  return next.includes('/dare/') && next.includes('/invite')
}

function SignupForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [dob, setDob] = useState('')
  const [ageOk, setAgeOk] = useState(false)
  const [checkEmail, setCheckEmail] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (username.length < 3) {
      setError('Username must be at least 3 characters.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password.length > 72) {
      setError('Password cannot be longer than 72 characters.')
      return
    }
    if (!ageOk || !dob) {
      setError('Confirm you are 18 or older and enter your date of birth.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`

    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: signupAuthMetadata({ username, dob }),
      },
    })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    if (data.session) {
      const saved = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ handle: username, displayName: username, dob, ageConfirmed: true }),
      })
      if (!saved.ok) {
        const body = await saved.json().catch(() => ({}))
        setError(body.error ?? 'Account created, but the profile could not be saved. Open Profile to finish.')
        setLoading(false)
        return
      }
      router.push(next)
      return
    }

    setCheckEmail(true)
    setLoading(false)
  }

  return (
    <main className="dare-page px-5 py-8">
      <div className="w-full max-w-sm mx-auto">
        <Wordmark />
        {inviteBounty(next) && (
          <p className="dare-card mt-5 p-3 text-sm">Sign in to accept this dare · Doer pays CHF 0</p>
        )}
        <h1 className="dare-page-h1 mt-6 mb-2">Start a dare.</h1>
        <p className="dare-muted text-sm mb-6">18+ only. The doer never pays.</p>
        {checkEmail ? (
          <div className="dare-card p-4">
            <p className="font-semibold mb-2">Check your email</p>
            <p className="text-sm dare-muted">We sent a confirmation link to {email}. Open it to finish signing up. You will come back here afterwards.</p>
            <Link href={`/login?next=${encodeURIComponent(next)}`} className="dare-link text-sm mt-4 inline-block">Already confirmed? Sign in</Link>
          </div>
        ) : (
          <>
            <GoogleButton next={next} />
            <p className="text-sm dare-muted mb-4">or create an account with email</p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label htmlFor="signup-username" className="block mb-1.5 text-sm font-semibold">Username</label>
                <input id="signup-username" type="text" value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} required placeholder="yourname" className="dare-input" />
              </div>
              <div>
                <label htmlFor="signup-email" className="block mb-1.5 text-sm font-semibold">Email</label>
                <input id="signup-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" className="dare-input" />
              </div>
              <div>
                <label htmlFor="signup-password" className="block mb-1.5 text-sm font-semibold">Password</label>
                <input id="signup-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="min. 6 characters" maxLength={72} className="dare-input" />
              </div>
              <div>
                <label htmlFor="signup-dob" className="block mb-1.5 text-sm font-semibold">Date of birth</label>
                <input id="signup-dob" type="date" value={dob} onChange={e => setDob(e.target.value)} required className="dare-input" />
              </div>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={ageOk} onChange={e => setAgeOk(e.target.checked)} className="mt-1" />
                I confirm I am 18 or older.
              </label>
              {error && <p className="text-sm dare-error" role="alert">{error}</p>}
              <button type="submit" disabled={loading} className="dare-btn w-full">{loading ? 'Creating account...' : 'Create account'}</button>
            </form>
            <p className="mt-5 text-sm dare-muted">
              Already have an account?{' '}
              <Link href={`/login?next=${encodeURIComponent(next)}`} className="dare-link">Sign in</Link>
            </p>
          </>
        )}
      </div>
    </main>
  )
}

export default function SignupPage() {
  return <Suspense><SignupForm /></Suspense>
}
