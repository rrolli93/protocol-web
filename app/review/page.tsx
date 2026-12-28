'use client'

import { useEffect, useState } from 'react'
import AuthGuard from '@/app/components/AuthGuard'

interface QueueRow {
  proof: { id: string; aiVerdict: string | null; aiRationale: string | null; aiConfidence: number | null; durationS: number }
  dare: { id: string; title: string; rules: string; deadlineAt: string } | null
}

export default function ReviewPage() {
  const [queue, setQueue] = useState<QueueRow[]>([])
  const [error, setError] = useState('')

  async function load() {
    const response = await fetch('/api/review')
    const body = await response.json()
    if (!response.ok) {
      setError(body.error === 'forbidden' ? 'Only an admin can open the queue.' : body.error)
      setQueue([])
      return
    }
    setError('')
    setQueue(body.queue ?? [])
  }

  useEffect(() => { load() }, [])

  async function act(id: string, action: 'approve' | 'reject' | 'retake') {
    const response = await fetch(`/api/review/${id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    const body = await response.json()
    if (!response.ok) setError(body.error ?? 'Action failed')
    await load()
  }

  return (
    <AuthGuard>
      <div className="dare-page">
        <div className="dare-shell-narrow py-8">
          <p className="dare-kicker">Admin</p>
          <h1 className="dare-page-h1 mt-3 mb-5">Review queue</h1>
          {error && <p className="text-sm mb-4 dare-error">{error}</p>}
          {queue.length === 0 && !error && (
            <div className="dare-card dare-empty">
              <h2 className="dare-page-h1">Nothing is waiting.</h2>
              <p className="text-sm mt-2 dare-muted">Proofs that need a person show up here.</p>
            </div>
          )}
          {queue.map((row) => (
            <article key={row.proof.id} className="dare-card p-5 mb-4">
              <h2 className="dare-card-title mb-1">{row.dare?.title ?? 'Dare'}</h2>
              <p className="text-sm mb-2 dare-muted">{row.dare?.rules}</p>
              <p className="text-xs mb-2 dare-muted">
                AI {row.proof.aiVerdict ?? 'n/a'} {row.proof.aiConfidence ?? ''} — {row.proof.aiRationale}
              </p>
              <video controls className="w-full mb-3" style={{ borderRadius: 12 }} src={`/api/proofs/${row.proof.id}/media`} />
              <div className="flex gap-2">
                <button type="button" onClick={() => act(row.proof.id, 'approve')} className="dare-btn-mint flex-1">Approve</button>
                <button type="button" onClick={() => act(row.proof.id, 'retake')} className="dare-btn-ghost flex-1">Retake</button>
                <button type="button" onClick={() => act(row.proof.id, 'reject')} className="dare-btn-ghost flex-1 dare-error">Reject</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </AuthGuard>
  )
}
