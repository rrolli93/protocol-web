'use client'

import { useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Suspense } from 'react'

function MockCheckout() {
  const params = useSearchParams()
  const router = useRouter()
  const sessionId = params.get('session_id') ?? ''
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function pay() {
    setBusy(true)
    const response = await fetch('/api/checkout/confirm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    })
    const body = await response.json()
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? 'Payment failed')
      return
    }
    router.push(`/checkout/success?session_id=${encodeURIComponent(sessionId)}`)
  }

  return (
    <main className="dare-page flex items-center justify-center px-4">
      <div className="dare-card max-w-sm w-full p-6">
        <p className="dare-kicker mb-2">Local checkout</p>
        <h1 className="font-display text-3xl mb-3" style={{ color: '#fff' }}>Confirm payment</h1>
        <p className="text-sm mb-4" style={{ color: '#c4bdd6' }}>No card is charged on this local path.</p>
        {error && <p className="text-sm mb-3" style={{ color: '#ffb4bc' }}>{error}</p>}
        <button type="button" onClick={pay} disabled={busy || !sessionId} className="dare-btn w-full py-3 disabled:opacity-40">
          {busy ? 'Paying…' : 'Confirm'}
        </button>
      </div>
    </main>
  )
}

export default function Page() {
  return <Suspense><MockCheckout /></Suspense>
}
