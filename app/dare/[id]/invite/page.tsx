'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { priceBounty, type FeeConfig } from '@/lib/dare/money'
import type { FailOutcome } from '@/lib/dare/types'
import { formatTicketClock } from '@/lib/dare/ui'
import PublicBar from '@/app/components/PublicBar'
import StatusTag from '@/app/components/StatusTag'

function InviteInner() {
  const params = useParams<{ id: string }>()
  const search = useSearchParams()
  const id = params.id
  const [dare, setDare] = useState<Record<string, unknown> | null>(null)
  const [missing, setMissing] = useState(false)
  const [paidMode, setPaidMode] = useState(false)
  const [simulated, setSimulated] = useState(false)
  const [fees, setFees] = useState<FeeConfig | null>(null)
  const [failOutcome, setFailOutcome] = useState<FailOutcome>('refund')
  const [amount, setAmount] = useState(2500)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ageOk, setAgeOk] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [fundOpen, setFundOpen] = useState(false)
  const [loadError, setLoadError] = useState('')

  async function load(): Promise<boolean> {
    if (!id) return false
    try {
      const response = await fetch(`/api/dares/${id}`)
      if (response.status === 404) {
        setMissing(true)
        setLoadError('')
        return true
      }
      if (!response.ok) {
        setLoadError('Could not load this dare.')
        return false
      }
      const body = await response.json()
      if (!body.dare) {
        setLoadError('Could not load this dare.')
        return false
      }
      setDare(body.dare)
      setMissing(false)
      setLoadError('')
      if (body.dare?.failOutcome === 'charity') setFailOutcome('charity')
      return true
    } catch {
      setLoadError('Could not load this dare.')
      return false
    }
  }

  useEffect(() => {
    if (!id) return
    let cancelled = false
    async function loadUntilReady() {
      for (let attempt = 0; attempt < 8 && !cancelled; attempt += 1) {
        const done = await load()
        if (done || cancelled) return
        await new Promise((resolve) => window.setTimeout(resolve, 400))
      }
    }
    void loadUntilReady()
    fetch('/api/me').then((response) => setSignedIn(response.ok)).catch(() => {})
    fetch('/api/config').then((response) => response.json()).then((body) => {
      setPaidMode(Boolean(body.paidMode))
      setSimulated(Boolean(body.simulatedPayments))
      if (body.fees) {
        setFees(body.fees)
        setAmount(body.fees.minBountyCents ?? 2000)
      }
    }).catch(() => {})
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [id])

  useEffect(() => {
    if (search.get('fund') === '1') setFundOpen(true)
  }, [search])

  async function accept() {
    setBusy(true)
    setMessage('')
    const response = await fetch(`/api/dares/${id}/accept`, { method: 'POST' })
    const body = await response.json()
    setBusy(false)
    if (response.status === 401) {
      window.location.href = `/login?next=${encodeURIComponent(`/dare/${id}/invite`)}`
      return
    }
    if (response.status === 403) {
      window.location.href = `/welcome?next=${encodeURIComponent(`/dare/${id}/invite`)}`
      return
    }
    if (!response.ok) {
      setMessage(body.error ?? 'Could not accept')
      return
    }
    setDare(body.dare)
  }

  async function fund() {
    if (!signedIn) {
      window.location.href = `/login?next=${encodeURIComponent(`/dare/${id}/invite?fund=1`)}`
      return
    }
    if (!ageOk) {
      setMessage('Confirm you are 18 or older to fund this dare.')
      return
    }
    setBusy(true)
    setMessage('')
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dareId: id, amountCents: amount, failOutcome, ageConfirmed: true }),
    })
    const body = await response.json()
    setBusy(false)
    if (response.status === 401) {
      window.location.href = `/login?next=${encodeURIComponent(`/dare/${id}/invite`)}`
      return
    }
    if (!response.ok) {
      setMessage(body.error ?? 'Checkout failed')
      return
    }
    window.location.href = body.url
  }

  async function share() {
    const url = window.location.href.split('?')[0]
    if (navigator.share) {
      await navigator.share({ title: String(dare?.title ?? 'Dare'), text: 'The doer never pays.', url }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  if (missing) {
    return <main className="dare-page px-5 py-16 text-center">Dare not found.</main>
  }
  if (!dare) {
    return (
      <main className="dare-page px-5 py-16 text-center">
        <p className="dare-muted">{loadError || 'Loading this dare…'}</p>
        {loadError && (
          <button type="button" className="dare-btn mt-4" onClick={() => { void load() }}>Try again</button>
        )}
      </main>
    )
  }

  const viewer = (dare.viewer ?? { isDoer: false, isFunder: false }) as { isDoer: boolean; isFunder: boolean }
  const bounty = Number(dare.bountyCents ?? 0)
  const checkoutOpen = paidMode || simulated
  const creator = String(dare.creatorName || dare.creatorHandle || '')
  const headline = creator ? `${creator} dared you.` : "You've been dared."

  return (
    <main className="dare-page pb-28">
      <PublicBar />
      <div className="dare-shell-narrow py-6">
        <p className="dare-page-h1 mb-5">{headline}</p>
        <article className="dare-ticket p-5">
          <div className="flex items-center justify-between gap-2">
            <StatusTag status={String(dare.status)} />
            <span className="font-nums">{formatTicketClock(String(dare.status ?? ''), String(dare.deadlineAt ?? ''), now)}</span>
          </div>
          <h1 className="dare-card-title mt-4" style={{ fontSize: 'clamp(36px, 8vw, 44px)' }}>{String(dare.title)}</h1>
          <p className="dare-bounty mt-3">{bounty ? `CHF ${(bounty / 100).toFixed(0)}` : 'Free'}</p>
          <p className="text-sm mt-3">{String(dare.rules)}</p>
          <p className="text-sm mt-2 dare-muted">You&apos;ll get a code word to show at the start.</p>
          <p className="mt-4"><span className="dare-kicker">DOER PAYS CHF 0</span></p>
          <p className="text-sm mt-3">The doer never pays.</p>
          <div className="dare-perforation" aria-hidden>
            <span className="dare-notch-left" />
            <span className="dare-notch-right" />
          </div>
          <p className="text-sm dare-muted">{Number(dare.capturedFunderCount ?? 0)} funders · anyone can open this invite</p>
        </article>
        {search.get('fund') === '1' && <p className="text-sm mt-4 dare-ok">Fund this bounty to put it live.</p>}
        {message && <p className="text-sm mt-3 dare-error">{message}</p>}
        {dare.mode === 'funded' && !viewer.isDoer && (dare.status === 'open' || dare.status === 'accepted') && (
          <div className="mt-5">
            <button type="button" className="dare-btn-ghost w-full mb-3" onClick={() => setFundOpen((open) => !open)}>
              Add to the bounty
            </button>
            {fundOpen && (
              <div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {(fees ? [fees.minBountyCents, 5000, 10000].filter((cents, index, list) => cents >= fees.minBountyCents && cents <= fees.maxBountyCents && list.indexOf(cents) === index) : [2000, 5000, 10000]).map((cents) => (
                    <button type="button" key={cents} onClick={() => setAmount(cents)} className={amount === cents ? 'dare-btn' : 'dare-btn-ghost'} style={{ minHeight: 48 }}>
                      CHF {cents / 100}
                    </button>
                  ))}
                </div>
                {dare.charity ? (
                  <label className="flex items-center gap-2 text-sm mb-2">
                    <input type="checkbox" checked={failOutcome === 'charity'} onChange={(event) => setFailOutcome(event.target.checked ? 'charity' : 'refund')} />
                    If this is missed, mark the bounty for {String((dare.charity as { name: string }).name)} instead of a refund
                  </label>
                ) : null}
                {fees && (
                  <details className="dare-card p-3 mb-3 text-sm dare-muted">
                    <summary>Fee breakdown</summary>
                    {priceBounty(amount, fees, dare.charity ? failOutcome : 'refund').lines.map((line) => (
                      <p key={line} className="mb-1">{line}</p>
                    ))}
                  </details>
                )}
                {signedIn && (
                  <label className="flex items-start gap-2 text-sm mb-3">
                    <input type="checkbox" checked={ageOk} onChange={(event) => setAgeOk(event.target.checked)} className="mt-1" />
                    I confirm I am 18 or older.
                  </label>
                )}
                <button type="button" onClick={fund} disabled={busy || !checkoutOpen} className="dare-btn-mint w-full disabled:opacity-40">
                  {checkoutOpen ? (signedIn ? 'Pay this bounty' : 'Sign in to fund') : 'Funding opens soon'}
                </button>
              </div>
            )}
          </div>
        )}
        <div className="flex gap-2 mt-4">
          <button type="button" onClick={share} className="dare-btn-ghost flex-1">{copied ? 'Copied' : 'Share'}</button>
          <Link href={`/dare/${id}`} className="dare-btn-ghost flex-1">Open dare</Link>
        </div>
        <img alt="Bounty Live card" src={`/api/og?dare=${id}&format=story`} className="mt-6 mx-auto w-full max-w-xs" style={{ borderRadius: 12 }} />
        {dare.replayPath ? (
          <Link href={String(dare.replayPath)} className="block text-center text-sm mt-4 dare-link">Watch the public replay</Link>
        ) : null}
      </div>
      {dare.mode === 'funded' && dare.status === 'open' && !viewer.isDoer && (
        <div className="dare-dock">
          <button type="button" onClick={accept} disabled={busy} className="dare-btn w-full">
            Accept dare · CHF 0
          </button>
        </div>
      )}
    </main>
  )
}

export default function InvitePage() {
  return (
    <Suspense fallback={<main className="dare-page px-5 py-16 text-center dare-muted">Loading this dare…</main>}>
      <InviteInner />
    </Suspense>
  )
}
