'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import AuthGuard from '@/app/components/AuthGuard'
import { dareProgress } from '@/lib/dare/present'

export default function DarePage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const [dare, setDare] = useState<Record<string, unknown> | null>(null)
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [report, setReport] = useState('')

  async function load() {
    const response = await fetch(`/api/dares/${id}`)
    if (!response.ok) return
    const body = await response.json()
    setDare(body.dare)
  }

  useEffect(() => {
    if (!id) return
    load()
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
  const progress = dareProgress(String(dare.status))
  const deadline = new Date(String(dare.deadlineAt ?? ''))
  const deadlineLabel = Number.isNaN(deadline.getTime()) ? '—' : deadline.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  const bountyLabel = Number(dare.bountyCents) ? `CHF ${(Number(dare.bountyCents) / 100).toFixed(0)}` : 'Open'
  const verified = dare.status === 'completed' || dare.status === 'paid_out'

  return (
    <AuthGuard>
      <div className="dare-page">
        <div className="max-w-lg mx-auto px-4 py-8">
          <p className="dare-kicker">{String(dare.mode)} · {String(dare.category ?? 'dare')}</p>
          <h1 className="font-display text-4xl mt-2 mb-3" style={{ color: '#fff' }}>{String(dare.title)}</h1>
          <p className="text-sm mb-5" style={{ color: '#c4bdd6' }}>{String(dare.rules)}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            {[
              ['Bounty', bountyLabel],
              ['Deadline', deadlineLabel],
              ['Funders', String(dare.capturedFunderCount ?? 0)],
              ['Progress', `${progress}%`],
            ].map(([label, value]) => (
              <div key={label} className="dare-card p-3">
                <p className="text-[11px] uppercase tracking-wider" style={{ color: '#9d96b4' }}>{label}</p>
                <p className="text-sm mt-1 font-medium" style={{ color: '#fff' }}>{value}</p>
              </div>
            ))}
          </div>
          <div className="dare-bar mb-5" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Dare progress">
            <span style={{ width: `${progress}%` }} />
          </div>
          {dare.status === 'in_review' && (
            <p className="text-sm mb-4" style={{ color: '#7dffe0' }}>Proof is in review. A person checks paid video claims, usually within a day.</p>
          )}
          {verified && (
            <p className="text-sm mb-4" style={{ color: '#7dffe0' }}>Verified proof. {dare.status === 'paid_out' ? 'The doer was paid.' : 'Settlement follows the dispute window.'}</p>
          )}
          {message && <p className="text-sm mb-3" style={{ color: '#ffb087' }}>{message}</p>}
          <div className="flex flex-col gap-2 mb-6">
            {viewer.isDoer && dare.status === 'accepted' && (
              <Link href={`/dare/${id}/proof`} className="dare-btn w-full py-3">Record proof</Link>
            )}
            {viewer.isDoer && verified && dare.mode === 'funded' && (
              <button type="button" onClick={connect} className="dare-btn-ghost w-full py-3">Set up payout</button>
            )}
            {verified && (
              <button type="button" onClick={shareWin} className="dare-btn-mint w-full py-3">Share your win</button>
            )}
            {viewer.isFunder && dare.status === 'completed' && (
              <div className="dare-card p-3">
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why should this be reviewed?" className="dare-input w-full mb-2" />
                <button type="button" onClick={dispute} className="dare-btn-ghost w-full py-2 text-sm" style={{ color: '#ffb4bc' }}>Dispute within the window</button>
              </div>
            )}
            {viewer.isAdmin && <Link href="/review" className="dare-btn-ghost w-full py-3 text-sm text-center">Open review queue</Link>}
            <div className="dare-card p-3">
              <label className="dare-kicker" htmlFor="report-reason">Report</label>
              <textarea id="report-reason" value={report} onChange={(event) => setReport(event.target.value)} placeholder="What is wrong with this dare?" className="dare-input w-full mb-2 mt-2" />
              <button type="button" onClick={async () => {
                const response = await fetch(`/api/dares/${id}/report`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reason: report }) })
                const body = await response.json()
                setMessage(response.ok ? 'Report received.' : (body.error ?? 'Could not report'))
              }} className="dare-btn-ghost w-full py-2 text-sm">Report</button>
            </div>
            <Link href={`/dare/${id}/invite`} className="text-center text-sm py-2" style={{ color: '#d7d1ff' }}>Share invite</Link>
          </div>
          {proofs.length > 0 && (
            <div className="dare-card p-4">
              <h2 className="dare-kicker mb-2">Proof</h2>
              {proofs.map((proof) => (
                <div key={String(proof.id)} className="text-sm mb-2" style={{ color: '#fff' }}>
                  <p>{String(proof.reviewStatus)} · verified proof</p>
                  {proof.aiRationale ? <p className="text-xs mt-1" style={{ color: '#c4bdd6' }}>{String(proof.aiRationale)}</p> : null}
                  <video className="mt-2 w-full rounded-lg aspect-[9/16] object-cover bg-black" controls playsInline src={`/api/proofs/${proof.id}/media`} />
                  {viewer.isDoer && verified && (
                    <button type="button" onClick={() => publishReplay(String(proof.id), proof.isPublic !== true)} className="dare-btn-ghost w-full py-2 text-sm mt-2">
                      {proof.isPublic === true ? 'Make replay private' : 'Publish public replay'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}
