'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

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
    <main className="dare-page flex items-center justify-center px-4">
      <div className="dare-card text-center max-w-sm p-6">
        <p className="dare-kicker">Bounty live</p>
        <h1 className="font-display text-3xl mt-2 mb-3" style={{ color: '#fff' }}>Payment submitted</h1>
        <p className="text-sm mb-6" style={{ color: '#c4bdd6' }}>{note}</p>
        {dareId && <img alt="Bounty Live card" src={`/api/og?dare=${dareId}&format=story`} className="w-40 mx-auto rounded-2xl mb-4" />}
        <button type="button" onClick={share} className="dare-btn-mint w-full py-3 mb-2" disabled={!dareId}>Share the dare</button>
        <Link href={dareId ? `/dare/${dareId}/invite` : '/dashboard'} className="dare-btn-ghost w-full py-3 inline-block">Open the invite</Link>
      </div>
    </main>
  )
}

export default function Page() {
  return <Suspense><SuccessInner /></Suspense>
}
