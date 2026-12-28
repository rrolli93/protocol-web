'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function ConnectMockPage() {
  const router = useRouter()
  const [error, setError] = useState('')

  async function finish() {
    const response = await fetch('/api/connect/mock-enabled', { method: 'POST' })
    const body = await response.json()
    if (!response.ok) {
      setError(body.error ?? 'Could not enable payouts')
      return
    }
    router.push('/dashboard')
  }

  return (
    <main className="dare-page flex items-center justify-center px-4">
      <div className="dare-card max-w-sm text-center p-6">
        <h1 className="font-display text-3xl mb-3" style={{ color: '#fff' }}>Payout setup</h1>
        <p className="text-sm mb-4" style={{ color: '#c4bdd6' }}>
          This local stand-in marks the payout account ready. Hosted Stripe onboarding is used when keys are configured.
        </p>
        {error && <p className="text-sm mb-3" style={{ color: '#ffb4bc' }}>{error}</p>}
        <button type="button" onClick={finish} className="dare-btn w-full py-3">Mark account ready</button>
      </div>
    </main>
  )
}
