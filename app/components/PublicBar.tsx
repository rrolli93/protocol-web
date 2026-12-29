'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import Wordmark from './Wordmark'

export default function PublicBar({ cinema = false }: { cinema?: boolean }) {
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    fetch('/api/me').then((response) => setSignedIn(response.ok)).catch(() => {})
  }, [])

  return (
    <header className="dare-nav">
      <div className="dare-topbar dare-shell" style={cinema ? { background: 'var(--dare-cinema)', borderColor: '#222' } : undefined}>
        <Wordmark cinema={cinema} />
        {signedIn ? (
          <Link href="/dashboard" className="dare-link text-sm">Dares</Link>
        ) : (
          <Link href="/login" className="dare-link text-sm">Sign in</Link>
        )}
      </div>
    </header>
  )
}
