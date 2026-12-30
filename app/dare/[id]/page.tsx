'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import AuthGuard from '@/app/components/AuthGuard'
import StatusTag from '@/app/components/StatusTag'
import { formatChfAmount, formatTicketClock, proofStatusLabel } from '@/lib/dare/ui'

export default function DarePage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const [dare, setDare] = useState<Record<string, unknown> | null>(null)
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [report, setReport] = useState('')
  const [more, setMore] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  async function load() {
    const response = await fetch(`/api/dares/${id}`)
    if (!response.ok) return
    const body = await response.json()
    setDare(body.dare)
  }

  useEffect(() => {
    if (!id) return
    load()
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [id])

  async function dispute() {
    const response = await fetch(`/api/dares/${id}/dispute`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reason }),
    })
    const body = await response.json()
    setMessage(response.ok ? 'Dispute opened. A reviewer will look at the proof.' : body.error)
    if (response.ok) load()
  }

  async function connect() {
    const response = await fetch('/api/connect/onboard', { method: 'POST' })
    const body = await response.json()
    if (!response.ok) {
      setMessage(body.error ?? 'Payout setup is unavailable')
      return
    }
    window.location.href = body.url
  }

  async function shareWin() {
    const url = `${window.location.origin}/dare/${id}/replay`
    const text = `Verified: ${String(dare?.title ?? 'Dare')}`
    if (navigator.share) {
      await navigator.share({ title: text, text: 'The doer never pays.', url }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
    setMessage('Win link copied.')
  }

  async function publishReplay(proofId: string, isPublic: boolean) {
    const response = await fetch(`/api/proofs/${proofId}/visibility`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ isPublic }),
    })
    const body = await response.json()
    setMessage(response.ok ? (isPublic ? 'Public replay is on.' : 'Replay is private again.') : (body.error ?? 'Could not update replay'))
    load()
  }

  if (!dare) {
    return <AuthGuard><div className="dare-page" /></AuthGuard>
  }

  const viewer = dare.viewer as { isDoer: boolean; isFunder: boolean; isAdmin: boolean }
  const proofs = (dare.proofs as Array<Record<string, unknown>>) ?? []
  const bountyLabel = formatChfAmount(Number(dare.bountyCents ?? 0))
  const verified = dare.status === 'completed' || dare.status === 'paid_out'

  return (
    <AuthGuard>
      <div className="dare-page pb-28">
        <div className="dare-shell-narrow py-6">
          <article className="dare-ticket p-5 mb-5">
            <div className="flex items-center justify-between gap-2">
              <StatusTag status={String(dare.status)} />
              <span className="font-nums">{formatTicketClock(String(dare.status ?? ''), String(dare.deadlineAt ?? ''), now)}</span>
            </div>
            <h1 className="dare-card-title mt-4">{String(dare.title)}</h1>
            <p className="dare-bounty mt-3">{bountyLabel}</p>
            <p className="text-sm mt-3">{String(dare.rules)}</p>
            <div className="dare-perforation" aria-hidden>
              <span className="dare-notch-left" />
              <span className="dare-notch-right" />
            </div>
            <p className="text-sm dare-muted">{Number(dare.capturedFunderCount ?? 0)} funders</p>
          </article>
          {dare.status === 'in_review' && (
            <p className="text-sm mb-4 dare-ok">
              {Number(dare.bountyCents ?? 0) > 0
                ? 'Proof is in review. A person checks paid video claims, usually within a day.'
                : 'Proof is in review. A person checks the clip if the automatic check is unsure, usually within a day.'}
            </p>
          )}
          {verified && (
            <p className="text-sm mb-4 dare-ok">Verified proof. {dare.status === 'paid_out' ? 'The doer was paid.' : 'Settlement follows the dispute window.'}</p>
          )}
          {message && <p className="text-sm mb-3 dare-error">{message}</p>}
          {proofs.length > 0 && (
            <div className="dare-card p-4 mb-4">
              <h2 className="font-display text-2xl uppercase mb-2">Proof</h2>
              {proofs.map((proof) => (
                <div key={String(proof.id)} className="text-sm mb-2">
                  <p>{proofStatusLabel(String(proof.reviewStatus ?? ''))}</p>
                  {proof.aiRationale ? <p className="text-xs mt-1 dare-muted">{String(proof.aiRationale)}</p> : null}
                  <video className="mt-2 w-full object-cover bg-[var(--dare-cinema)] aspect-[9/16]" style={{ borderRadius: 12 }} controls playsInline src={`/api/proofs/${proof.id}/media`} />
                  {viewer.isDoer && verified && (
                    <button type="button" onClick={() => publishReplay(String(proof.id), proof.isPublic !== true)} className="dare-btn-ghost w-full mt-2">
                      {proof.isPublic === true ? 'Make replay private' : 'Publish public replay'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          <button type="button" className="dare-btn-ghost w-full mb-3" onClick={() => setMore((open) => !open)} aria-expanded={more}>
            ••• More
          </button>
          {more && (
            <div className="dare-card p-4 mb-4 flex flex-col gap-3">
              {viewer.isFunder && dare.status === 'completed' && (
                <div>
                  <textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why should this be reviewed?" className="dare-input w-full mb-2" />
                  <button type="button" onClick={dispute} className="dare-btn-ghost w-full dare-error">Dispute within the window</button>
                </div>
              )}
              {viewer.isAdmin && <Link href="/review" className="dare-btn-ghost w-full">Open review queue</Link>}
              <label className="text-sm font-semibold" htmlFor="report-reason">Report</label>
              <textarea id="report-reason" value={report} onChange={(event) => setReport(event.target.value)} placeholder="What is wrong with this dare?" className="dare-input w-full" />
              <button type="button" onClick={async () => {
                const response = await fetch(`/api/dares/${id}/report`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reason: report }) })
                const body = await response.json()
                setMessage(response.ok ? 'Report received.' : (body.error ?? 'Could not report'))
              }} className="dare-btn-ghost w-full">Report</button>
              <Link href={`/dare/${id}/invite`} className="dare-link text-center">Share invite</Link>
            </div>
          )}
        </div>
        <div className="dare-dock">
          {viewer.isDoer && dare.status === 'accepted' && (
            <Link href={`/dare/${id}/proof`} className="dare-btn w-full">Record proof</Link>
          )}
          {viewer.isDoer && verified && dare.mode === 'funded' && (
            <button type="button" onClick={connect} className="dare-btn-ghost w-full">Set up payout</button>
          )}
          {verified && (
            <button type="button" onClick={shareWin} className="dare-btn w-full">Share your win</button>
          )}
          {!(viewer.isDoer && dare.status === 'accepted') && !verified && (
            <Link href={`/dare/${id}/invite`} className="dare-btn w-full">Share invite</Link>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}
