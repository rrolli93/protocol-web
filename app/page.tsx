'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import LiveDareTicket from './components/LiveDareTicket'
import PublicBar from './components/PublicBar'

export default function LandingPage() {
  const [email, setEmail] = useState('')
  const [age, setAge] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    if (code) {
      const next = params.get('next') ?? '/dashboard'
      window.location.replace(`/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`)
      return
    }
    fetch('/api/me').then((response) => setSignedIn(response.ok)).catch(() => {})
  }, [])

  async function join(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const response = await fetch('/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, ageConfirmed: age }),
    })
    const body = await response.json()
    setBusy(false)
    setMessage(response.ok ? 'You are on the list. We will only use this address for early access.' : (body.error ?? 'Could not save that email'))
  }

  const createHref = signedIn ? '/create' : '/signup'

  return (
    <main className="dare-page">
      <PublicBar />

      <section className="dare-shell dare-hero grid lg:grid-cols-[1.05fr_0.95fr] gap-6 lg:gap-8 items-start">
        <div>
          <p className="dare-kicker">FRIEND-FUNDED CHALLENGES</p>
          <h1 className="dare-hero-h1 mt-3 mb-3">Put money on a friend.</h1>
          <p className="text-[17px] md:text-lg max-w-xl dare-muted">
            They do the dare. You put up the CHF. The doer never pays. Video proof decides.
          </p>
          <div className="mt-5">
            <Link href={createHref} className="dare-btn w-full lg:w-auto px-6">Dare a friend →</Link>
            <p className="text-sm dare-muted mt-2">The doer pays CHF 0.</p>
          </div>
        </div>
        <LiveDareTicket />
      </section>

      <section className="dare-shell pb-12">
        <h2 className="dare-page-h1 mb-6">How it works</h2>
        <ol className="grid md:grid-cols-3 gap-6">
          {[
            ['1', 'Fund', 'A friend puts up CHF.'],
            ['2', 'Prove', 'One continuous video with a code word.'],
            ['3', 'Settle', 'Done pays the doer. Missed refunds the funder.'],
          ].map(([step, title, copy]) => (
            <li key={step} className="border-t-2 border-[var(--dare-ink)] pt-4">
              <p className="font-nums text-4xl">{step}</p>
              <p className="font-display text-3xl mt-2 uppercase">{title}</p>
              <p className="dare-muted mt-2">{copy}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="dare-shell pb-12">
        <ul>
          {[
            ['No entry fee', 'The doer never puts money in. A funder pays the bounty.'],
            ['Proof, not promises', 'A code word and one continuous clip. A person reviews the edge cases.'],
            ['Clear money', 'The fee is shown before anyone pays. A miss refunds the funder, or goes to charity if they chose that.'],
          ].map(([title, copy]) => (
            <li key={title} className="py-4 border-t border-[var(--dare-line)]">
              <h2 className="font-display text-2xl uppercase">{title}</h2>
              <p className="text-sm mt-1 dare-muted">{copy}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="dare-shell-narrow pb-20">
        <form onSubmit={join} className="dare-card p-5 md:p-6">
          <h2 className="font-display text-3xl uppercase mb-1">Early access</h2>
          <p className="text-sm mb-4 dare-muted">
            18+ only. This beta runs free verified challenges. Paid bounties come later. The doer never pays.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="sr-only" htmlFor="waitlist-email">Email</label>
            <input id="waitlist-email" value={email} onChange={(event) => setEmail(event.target.value)} type="email" required placeholder="you@example.com" className="dare-input flex-1" />
            <button disabled={busy} className="dare-btn px-5">{busy ? 'Saving…' : 'Join the list'}</button>
          </div>
          <label className="flex items-start gap-2 text-sm mt-4">
            <input type="checkbox" checked={age} onChange={(event) => setAge(event.target.checked)} className="mt-1" />
            I confirm I am 18 or older.
          </label>
          {message && <p className="text-sm mt-3 dare-ok" role="status">{message}</p>}
        </form>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm mt-5" aria-label="Legal">
          <Link href="/legal/payouts" className="dare-link">How payouts work</Link>
          <Link href="/legal/terms" className="dare-link">Terms (draft)</Link>
          <Link href="/legal/privacy" className="dare-link">Privacy (draft)</Link>
        </nav>
      </section>
    </main>
  )
}
