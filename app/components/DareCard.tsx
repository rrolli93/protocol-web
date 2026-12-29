'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import StatusTag from './StatusTag'
import { formatChfAmount, formatTicketClock } from '@/lib/dare/ui'

export interface DareCardData {
  id: string
  title: string
  status: string
  mode: string
  category?: string
  deadlineAt: string
  bountyCents: number
  funderCount: number
  progress: number
}

export default function DareCard({ dare }: { dare: DareCardData }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <Link href={`/dare/${dare.id}`} className="dare-ticket dare-card-link block p-4">
      <div className="flex items-start justify-between gap-3">
        <StatusTag status={dare.status} />
        <span className="font-nums text-lg">{formatTicketClock(dare.status, dare.deadlineAt, now)}</span>
      </div>
      <h3 className="dare-card-title mt-3">{dare.title}</h3>
      <p className="dare-bounty mt-3" style={{ fontSize: 40 }}>{formatChfAmount(dare.bountyCents)}</p>
      <p className="dare-muted text-sm mt-2">{dare.funderCount} {dare.funderCount === 1 ? 'funder' : 'funders'}</p>
    </Link>
  )
}
