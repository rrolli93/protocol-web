'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Wordmark from '@/app/components/Wordmark'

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
    <main className="dare-page px-5 py-10">
      <div className="dare-card max-w-sm text-center mx-auto p-6">
        <Wordmark />
        <h1 className="dare-page-h1 mt-6 mb-3">Payout setup</h1>
        <p className="text-sm mb-4 dare-muted">
          This step marks the payout account ready so you can keep testing. Hosted payout setup is used when payments are open.
        </p>
        {error && <p className="text-sm mb-3 dare-error">{error}</p>}
        <button type="button" onClick={finish} className="dare-btn w-full">Mark account ready</button>
      </div>
    </main>
  )
}
