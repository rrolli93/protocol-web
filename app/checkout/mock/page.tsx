'use client'

import { useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Suspense } from 'react'
import Wordmark from '@/app/components/Wordmark'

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
    <main className="dare-page px-5 py-10">
      <div className="dare-card max-w-sm w-full mx-auto p-6">
        <Wordmark />
        <p className="dare-kicker mt-5 mb-2">Local checkout</p>
        <h1 className="dare-page-h1 mb-3">Confirm payment</h1>
        <p className="text-sm mb-4 dare-muted">No card is charged for this confirmation.</p>
        {error && <p className="text-sm mb-3 dare-error">{error}</p>}
        <button type="button" onClick={pay} disabled={busy || !sessionId} className="dare-btn w-full disabled:opacity-40">
          {busy ? 'Paying…' : 'Confirm'}
        </button>
      </div>
    </main>
  )
}

export default function Page() {
  return <Suspense><MockCheckout /></Suspense>
}
