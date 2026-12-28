'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { priceBounty, type FeeConfig } from '@/lib/dare/money'
import type { FailOutcome } from '@/lib/dare/types'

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

  async function load() {
    const response = await fetch(`/api/dares/${id}`)
    if (!response.ok) {
      setMissing(true)
      return
    }
    const body = await response.json()
    setDare(body.dare)
    if (body.dare?.failOutcome === 'charity') setFailOutcome('charity')
  }

  useEffect(() => {
    if (!id) return
    load()
    fetch('/api/me').then((response) => setSignedIn(response.ok)).catch(() => {})
    fetch('/api/config').then((response) => response.json()).then((body) => {
      setPaidMode(Boolean(body.paidMode))
      setSimulated(Boolean(body.simulatedPayments))
      if (body.fees) {
        setFees(body.fees)
        setAmount(body.fees.minBountyCents ?? 2000)
      }
    }).catch(() => {})
  }, [id])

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
    return <main className="dare-page px-4 py-16 text-center">Dare not found.</main>
  }
  if (!dare) {
    return <main className="dare-page" />
  }

  const viewer = dare.viewer as { isDoer: boolean; isFunder: boolean }
  const bounty = Number(dare.bountyCents ?? 0)
  const checkoutOpen = paidMode || simulated

  return (
    <main className="dare-page px-4 py-10">
      <div className="max-w-lg mx-auto">
        <Link href="/" className="font-display text-lg font-extrabold" style={{ color: '#fff' }}>DARE</Link>
        <p className="dare-kicker mt-6">Friend-funded challenge</p>
        <h1 className="font-display text-4xl mt-2 mb-3" style={{ color: '#fff' }}>{String(dare.title)}</h1>
        <p className="text-sm mb-5" style={{ color: '#c4bdd6' }}>{String(dare.rules)}</p>
        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          {[
            ['Bounty', bounty ? `CHF ${(bounty / 100).toFixed(0)}` : 'Open'],
            ['Status', String(dare.status)],
            ['Kind', dare.mode === 'solo' ? 'Solo' : 'Friend-funded'],
          ].map(([label, value]) => (
            <div key={label} className="dare-card p-3">
              <p className="text-sm" style={{ color: '#ffffff' }}>{value}</p>
              <p className="text-xs mt-1 dare-kicker">{label}</p>
            </div>
          ))}
        </div>
        <div className="dare-card p-4 mb-4">
          <p className="text-sm" style={{ color: '#ffffff' }}>The doer never pays.</p>
          <p className="text-xs mt-2" style={{ color: '#c4bdd6' }}>Anyone can open this invite. Proof videos stay private unless the doer publishes a replay after verification.</p>
        </div>
        {search.get('fund') === '1' && <p className="text-sm mb-3" style={{ color: '#7dffe0' }}>Fund this bounty to put it live.</p>}
        {message && <p className="text-sm mb-3" style={{ color: '#ffb087' }}>{message}</p>}
        {dare.mode === 'funded' && dare.status === 'open' && !viewer.isDoer && (
          <button type="button" onClick={accept} disabled={busy} className="dare-btn w-full py-3 mb-3">
            I will do this
          </button>
        )}
        {dare.mode === 'funded' && !viewer.isDoer && (dare.status === 'open' || dare.status === 'accepted') && (
          <div className="mb-4">
            <div className="grid grid-cols-3 gap-2 mb-2">
              {(fees ? [fees.minBountyCents, 5000, 10000].filter((cents, index, list) => cents >= fees.minBountyCents && cents <= fees.maxBountyCents && list.indexOf(cents) === index) : [2000, 5000, 10000]).map((cents) => (
                <button type="button" key={cents} onClick={() => setAmount(cents)} className={amount === cents ? 'dare-btn py-2 text-xs' : 'dare-btn-ghost py-2 text-xs'}>
                  CHF {cents / 100}
                </button>
              ))}
            </div>
            {dare.charity ? (
              <label className="flex items-center gap-2 text-sm mb-2" style={{ color: '#ffffff' }}>
                <input type="checkbox" checked={failOutcome === 'charity'} onChange={(event) => setFailOutcome(event.target.checked ? 'charity' : 'refund')} />
                If this is missed, mark the bounty for {String((dare.charity as { name: string }).name)} instead of a refund
              </label>
            ) : null}
            {fees && (
              <div className="dare-card p-3 mb-3 text-sm" style={{ color: '#c4bdd6' }}>
                {priceBounty(amount, fees, dare.charity ? failOutcome : 'refund').lines.map((line) => (
                  <p key={line} className="mb-1">{line}</p>
                ))}
              </div>
            )}
            {signedIn && (
              <label className="flex items-start gap-2 text-sm mb-3" style={{ color: '#e7e2f4' }}>
                <input type="checkbox" checked={ageOk} onChange={(event) => setAgeOk(event.target.checked)} className="mt-1" />
                I confirm I am 18 or older.
              </label>
            )}
            <button type="button" onClick={fund} disabled={busy || !checkoutOpen} className="dare-btn-mint w-full py-3 disabled:opacity-40">
              {checkoutOpen ? (signedIn ? 'Pay this bounty' : 'Sign in to fund') : 'Funding opens soon'}
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={share} className="dare-btn-ghost flex-1 py-3 text-sm">{copied ? 'Copied' : 'Share'}</button>
          <Link href={`/dare/${id}`} className="dare-btn-ghost flex-1 py-3 text-sm text-center">Open dare</Link>
        </div>
        <img alt="Bounty Live card" src={`/api/og?dare=${id}&format=story`} className="mt-6 mx-auto w-full max-w-xs rounded-2xl" />
        {dare.replayPath ? (
          <Link href={String(dare.replayPath)} className="block text-center text-sm mt-4" style={{ color: '#d7d1ff' }}>Watch the public replay</Link>
        ) : null}
      </div>
    </main>
  )
}

export default function InvitePage() {
  return <Suspense><InviteInner /></Suspense>
}
