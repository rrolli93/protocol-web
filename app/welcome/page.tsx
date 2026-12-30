'use client'

import { FormEvent, Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { safeNextPath } from '@/lib/dare/auth-google'
import { flushPendingProfile } from '@/lib/dare/pending-profile'
import Wordmark from '@/app/components/Wordmark'

function WelcomeForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const [handle, setHandle] = useState('')
  const [dob, setDob] = useState('')
  const [ageOk, setAgeOk] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    flushPendingProfile().catch(() => false).finally(() => {
      fetch('/api/me').then(async (response) => {
        if (!response.ok) {
          router.replace(`/login?next=${encodeURIComponent(next)}`)
          return
        }
        const body = await response.json()
        setHandle(body.user?.handle ?? '')
        if (body.user?.dob) setDob(body.user.dob)
        if (body.user?.ageConfirmed) window.location.replace(next)
      }).catch(() => {})
    })
  }, [next, router])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!ageOk || !dob) {
      setError('Confirm you are 18 or older and enter your date of birth.')
      return
    }
    const response = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ handle, displayName: handle, dob, ageConfirmed: true }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
      setError(body.error ?? 'Could not save your profile')
      return
    }
    window.location.replace(next)
  }

  return (
    <main className="dare-page px-5 py-8">
      <form onSubmit={save} className="w-full max-w-sm mx-auto">
        <Wordmark />
        <h1 className="dare-page-h1 mt-6 mb-2">Finish your profile.</h1>
        <p className="text-sm mb-4 dare-muted">You are signed in. Pick a name and confirm you are 18 or older. Then we will take you back.</p>
        <label className="block mb-1 text-sm font-semibold" htmlFor="welcome-handle">Name</label>
        <input id="welcome-handle" aria-label="Name" value={handle} onChange={(event) => setHandle(event.target.value.toLowerCase().replace(/\s/g, ''))} required minLength={3} className="dare-input mb-3" />
        <label className="block mb-1 text-sm font-semibold" htmlFor="welcome-dob">Date of birth</label>
        <input id="welcome-dob" aria-label="Date of birth" type="date" value={dob} onChange={(event) => setDob(event.target.value)} required className="dare-input mb-3" />
        <label className="flex items-start gap-2 text-sm mb-4">
          <input type="checkbox" checked={ageOk} onChange={(event) => setAgeOk(event.target.checked)} className="mt-1" />
          I confirm I am 18 or older.
        </label>
        {error && <p className="text-sm mb-3 dare-error">{error}</p>}
        <button className="dare-btn w-full">Continue</button>
      </form>
    </main>
  )
}

export default function WelcomePage() {
  return <Suspense><WelcomeForm /></Suspense>
}
