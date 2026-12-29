'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import AuthGuard from '@/app/components/AuthGuard'
import DareCard, { type DareCardData } from '@/app/components/DareCard'
import { isSettled, needsAction } from '@/lib/dare/ui'

export default function DashboardPage() {
  const [handle, setHandle] = useState('friend')
  const [dares, setDares] = useState<DareCardData[]>([])
  const [notes, setNotes] = useState<Array<{ id: string; title: string; body: string; dareId: string | null }>>([])
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/me').then(async (response) => {
      if (!response.ok) {
        setError('Sign in to see your dares.')
        return
      }
      const body = await response.json()
      setHandle(body.user?.handle ?? 'friend')
      setDares(body.dares ?? [])
    }).catch(() => setError('Could not load dares.'))
    fetch('/api/notifications').then(async (response) => {
      if (!response.ok) return
      const body = await response.json()
      setNotes(body.notifications ?? [])
    }).catch(() => {})
  }, [])

  const action = useMemo(() => dares.filter((dare) => needsAction(dare.status)).sort((a, b) => +new Date(a.deadlineAt) - +new Date(b.deadlineAt)), [dares])
  const live = useMemo(() => dares.filter((dare) => !needsAction(dare.status) && !isSettled(dare.status)), [dares])
  const settled = useMemo(() => dares.filter((dare) => isSettled(dare.status)), [dares])
  const turn = action[0]

  return (
    <AuthGuard>
      <div className="dare-page">
        <div className="dare-shell py-8">
          <p className="dare-kicker">YOUR TURN</p>
          <h1 className="dare-page-h1 mt-3">Hello, {handle}</h1>
          {turn && (
            <div className="mt-5 mb-6">
              <DareCard dare={turn} />
              <Link href={turn.status === 'accepted' ? `/dare/${turn.id}/proof` : `/dare/${turn.id}`} className="dare-btn w-full mt-3">
                {turn.status === 'accepted' ? 'Record proof →' : 'Open dare →'}
              </Link>
            </div>
          )}
          {error && <p className="text-sm mb-4 dare-error">{error}</p>}
          {notes.length > 0 && (
            <div className="dare-card p-4 mb-5">
              <p className="dare-kicker mb-2">Notifications</p>
              {notes.slice(0, 5).map((note) => (
                <div key={note.id} className="mb-2">
                  <p className="text-sm font-semibold">{note.title}</p>
                  <p className="text-xs dare-muted">{note.body}</p>
                </div>
              ))}
            </div>
          )}
          {dares.length === 0 && !error && (
            <div className="dare-card dare-empty">
              <h2 className="dare-page-h1">No dares yet.</h2>
              <p className="text-sm mt-2 max-w-sm mx-auto dare-muted">
                Dare a friend. They do the challenge. A friend can fund it. The doer never puts money in.
              </p>
              <Link href="/create" className="dare-btn mt-6 px-5">Dare a friend</Link>
            </div>
          )}
          {action.length > 1 && (
            <section className="mb-6">
              <h2 className="font-display text-3xl uppercase mb-3">Needs action</h2>
              <div className="flex flex-col gap-3">{action.slice(1).map((dare) => <DareCard key={dare.id} dare={dare} />)}</div>
            </section>
          )}
          {live.length > 0 && (
            <section className="mb-6">
              <h2 className="font-display text-3xl uppercase mb-3">Live</h2>
              <div className="flex flex-col gap-3">{live.map((dare) => <DareCard key={dare.id} dare={dare} />)}</div>
            </section>
          )}
          {settled.length > 0 && (
            <section className="mb-6">
              <h2 className="font-display text-3xl uppercase mb-3">Settled</h2>
              <div className="flex flex-col gap-3">{settled.map((dare) => <DareCard key={dare.id} dare={dare} />)}</div>
            </section>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}
