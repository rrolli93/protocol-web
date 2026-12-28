'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Wordmark from '@/app/components/Wordmark'

function SuccessInner() {
  const params = useSearchParams()
  const sessionId = params.get('session_id') ?? ''
  const [note, setNote] = useState('Confirming the payment.')
  const [dareId, setDareId] = useState<string | null>(null)

  useEffect(() => {
    if (!sessionId || sessionId.includes('{')) return
    fetch('/api/checkout/confirm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    }).then(async (response) => {
      const body = await response.json().catch(() => ({}))
      if (body.dareId) setDareId(body.dareId)
      if (response.status === 404) {
        setNote('Payment submitted. The bounty appears on the dare in a few seconds.')
        return
      }
      setNote(response.ok ? 'Bounty is live. Share the dare.' : (body.error ?? 'Could not confirm'))
    }).catch(() => setNote('Could not reach the server.'))
  }, [sessionId])

  async function share() {
    if (!dareId) return
    const url = `${window.location.origin}/dare/${dareId}/invite`
    if (navigator.share) {
      await navigator.share({ title: 'Bounty live', text: 'The doer never pays.', url }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
  }

  return (
    <main className="dare-page px-5 py-10">
      <div className="dare-ticket max-w-sm mx-auto p-6 text-center">
        <Wordmark />
        <p className="dare-kicker mt-5">Bounty live</p>
        <h1 className="dare-page-h1 mt-3 mb-3">Payment submitted</h1>
        <p className="text-sm mb-6 dare-muted">{note}</p>
        {dareId && <img alt="Bounty Live card" src={`/api/og?dare=${dareId}&format=story`} className="w-40 mx-auto mb-4" style={{ borderRadius: 12 }} />}
        <button type="button" onClick={share} className="dare-btn w-full mb-2" disabled={!dareId}>Share the dare</button>
        <Link href={dareId ? `/dare/${dareId}/invite` : '/dashboard'} className="dare-btn-ghost w-full">Open the invite</Link>
      </div>
    </main>
  )
}

export default function Page() {
  return <Suspense><SuccessInner /></Suspense>
}
