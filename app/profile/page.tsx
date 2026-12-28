'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import AuthGuard from '@/app/components/AuthGuard'
import DareCard, { type DareCardData } from '@/app/components/DareCard'

function ProfilePageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [handle, setHandle] = useState('friend')
  const [displayName, setDisplayName] = useState('Friend')
  const [ownDares, setOwnDares] = useState<DareCardData[]>([])
  const [loading, setLoading] = useState(true)
  const [doneCount, setDoneCount] = useState(0)

  const stravaParam = searchParams.get('strava')
  const ouraParam = searchParams.get('oura')

  useEffect(() => {
    async function load() {
      const me = await fetch('/api/me')
      if (me.ok) {
        const body = await me.json()
        setHandle(body.user?.handle ?? 'friend')
        setDisplayName(body.user?.displayName ?? body.user?.handle ?? 'Friend')
        const dares = (body.dares ?? []) as DareCardData[]
        setOwnDares(dares)
        setDoneCount(dares.filter((dare) => dare.status === 'completed' || dare.status === 'paid_out').length)
      }
      setLoading(false)
    }
    load()
  }, [])

  async function handleSignOut() {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
    } catch {
      // Demo sessions do not use Supabase.
    }
    await fetch('/api/dev/session', { method: 'DELETE' }).catch(() => {})
    router.push('/')
  }

  const initials = handle.slice(0, 2).toUpperCase()

  return (
    <AuthGuard>
      <div className="dare-page">
        <div className="max-w-2xl mx-auto px-4 py-8">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: '#8b7cff', borderTopColor: 'transparent' }} />
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center mb-8">
                <div className="dare-hero-mark w-20 h-20 text-2xl mb-4" style={{ width: 84, height: 84, borderRadius: 28, fontSize: 28 }}>
                  {initials}
                </div>
                <h1 className="font-display text-3xl" style={{ color: '#fff' }}>{displayName}</h1>
                <p className="text-sm mt-1" style={{ color: '#c4bdd6' }}>@{handle}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-6">
                <div className="dare-card p-4 text-center">
                  <p className="dare-kicker">Dares</p>
                  <p className="font-display text-3xl mt-1" style={{ color: '#fff' }}>{ownDares.length}</p>
                </div>
                <div className="dare-card p-4 text-center">
                  <p className="dare-kicker">Verified</p>
                  <p className="font-display text-3xl mt-1" style={{ color: '#7dffe0' }}>{doneCount}</p>
                </div>
              </div>

              <div className="mb-8">
                <h2 className="dare-kicker mb-3">Your dares</h2>
                {ownDares.length === 0 ? (
                  <div className="dare-card dare-empty">
                    <h3 className="font-display text-2xl" style={{ color: '#fff' }}>No dares yet.</h3>
                    <p className="text-sm mt-2" style={{ color: '#c4bdd6' }}>Dare a friend. The doer never pays.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {ownDares.map((dare) => <DareCard key={dare.id} dare={dare} />)}
                  </div>
                )}
              </div>

              <div className="dare-card p-4 mb-6">
                <h2 className="dare-kicker mb-3">Connections</h2>
                {ouraParam === 'connected' && <p className="text-sm mb-3" style={{ color: '#7dffe0' }}>Oura connected.</p>}
                {ouraParam === 'error' && <p className="text-sm mb-3" style={{ color: '#ffb4bc' }}>Oura connection failed. Try again.</p>}
                {stravaParam === 'connected' && <p className="text-sm mb-3" style={{ color: '#7dffe0' }}>Strava connected.</p>}
                {stravaParam === 'error' && <p className="text-sm mb-3" style={{ color: '#ffb4bc' }}>Strava connection failed. Try again.</p>}
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#fff' }}>Strava</p>
                    <p className="text-xs" style={{ color: '#c4bdd6' }}>Optional. Outdoor activity stays off payment decisions until verification is signed off.</p>
                  </div>
                  <a href="/api/strava/start" className="dare-btn-ghost px-3 py-2 text-xs">Connect</a>
                </div>
                <div className="h-px my-2" style={{ background: 'rgba(255,255,255,0.08)' }} />
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#fff' }}>Oura</p>
                    <p className="text-xs" style={{ color: '#c4bdd6' }}>Optional wellness connection. Not used to settle a dare.</p>
                  </div>
                  <a href="/api/oura/start" className="dare-btn-ghost px-3 py-2 text-xs">Connect</a>
                </div>
              </div>

              <button type="button" onClick={handleSignOut} className="dare-btn-ghost w-full py-3 text-sm">Sign Out</button>
            </>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfilePageInner />
    </Suspense>
  )
}
