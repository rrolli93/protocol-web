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
  const [dob, setDob] = useState('')
  const [ageOk, setAgeOk] = useState(false)
  const [ageConfirmed, setAgeConfirmed] = useState(true)
  const [profileError, setProfileError] = useState('')
  const [profileSaved, setProfileSaved] = useState('')

  const stravaParam = searchParams.get('strava')
  const ouraParam = searchParams.get('oura')

  useEffect(() => {
    async function load() {
      const me = await fetch('/api/me')
      if (me.ok) {
        const body = await me.json()
        setHandle(body.user?.handle ?? 'friend')
        setDisplayName(body.user?.displayName ?? body.user?.handle ?? 'Friend')
        setDob(body.user?.dob ?? '')
        setAgeConfirmed(body.user?.ageConfirmed === true)
        setAgeOk(body.user?.ageConfirmed === true)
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
        <div className="dare-shell-narrow py-8">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="dare-spinner" />
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center mb-8">
                <div className="w-20 h-20 mb-4 grid place-items-center font-display text-3xl" style={{ background: 'var(--dare-ink)', color: '#fff', borderRadius: 12 }}>
                  {initials}
                </div>
                <h1 className="dare-page-h1">{displayName}</h1>
                <p className="text-sm mt-1 dare-muted">@{handle}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-6">
                <div className="dare-card p-4 text-center">
                  <p className="text-sm dare-muted">Dares</p>
                  <p className="font-nums text-4xl mt-1">{ownDares.length}</p>
                </div>
                <div className="dare-card p-4 text-center">
                  <p className="text-sm dare-muted">Verified</p>
                  <p className="font-nums text-4xl mt-1" style={{ color: 'var(--dare-won)' }}>{doneCount}</p>
                </div>
              </div>

              <div className="mb-8">
                <h2 className="font-display text-3xl uppercase mb-3">Your dares</h2>
                {ownDares.length === 0 ? (
                  <div className="dare-card dare-empty">
                    <h3 className="font-display text-2xl uppercase">No dares yet.</h3>
                    <p className="text-sm mt-2 dare-muted">Dare a friend. The doer never pays.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {ownDares.map((dare) => <DareCard key={dare.id} dare={dare} />)}
                  </div>
                )}
              </div>

              {!ageConfirmed && (
                <form
                  className="dare-card p-4 mb-6"
                  onSubmit={async (event) => {
                    event.preventDefault()
                    setProfileError('')
                    setProfileSaved('')
                    if (!ageOk || !dob) {
                      setProfileError('Confirm you are 18 or older and enter your date of birth.')
                      return
                    }
                    const response = await fetch('/api/me', {
                      method: 'PATCH',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({ handle, displayName, dob, ageConfirmed: true }),
                    })
                    const body = await response.json().catch(() => ({}))
                    if (!response.ok) {
                      setProfileError(body.error ?? 'Could not save your age confirmation')
                      return
                    }
                    setAgeConfirmed(true)
                    setProfileSaved('Age confirmation saved.')
                  }}
                >
                  <h2 className="font-display text-2xl uppercase mb-3">Confirm you are 18+</h2>
                  <p className="text-sm dare-muted mb-3">Dare needs a date of birth and an 18+ confirmation before you can create or accept a dare.</p>
                  <label className="block mb-1 text-sm font-semibold" htmlFor="profile-dob">Date of birth</label>
                  <input id="profile-dob" type="date" value={dob} onChange={(event) => setDob(event.target.value)} required className="dare-input mb-3" />
                  <label className="flex items-start gap-2 text-sm mb-3">
                    <input type="checkbox" checked={ageOk} onChange={(event) => setAgeOk(event.target.checked)} className="mt-1" />
                    I confirm I am 18 or older.
                  </label>
                  {profileError && <p className="text-sm mb-3 dare-error">{profileError}</p>}
                  {profileSaved && <p className="text-sm mb-3 dare-ok">{profileSaved}</p>}
                  <button className="dare-btn w-full">Save confirmation</button>
                </form>
              )}

              <div className="dare-card p-4 mb-6">
                <h2 className="font-display text-2xl uppercase mb-3">Connections</h2>
                {ouraParam === 'connected' && <p className="text-sm mb-3 dare-ok">Oura connected.</p>}
                {ouraParam === 'error' && <p className="text-sm mb-3 dare-error">Oura connection failed. Try again.</p>}
                {stravaParam === 'connected' && <p className="text-sm mb-3 dare-ok">Strava connected.</p>}
                {stravaParam === 'error' && <p className="text-sm mb-3 dare-error">Strava connection failed. Try again.</p>}
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">Strava</p>
                    <p className="text-xs dare-muted">Optional. Outdoor activity stays off payment decisions until verification is signed off.</p>
                  </div>
                  <a href="/api/strava/start" className="dare-btn-ghost px-3" style={{ minHeight: 40 }}>Connect</a>
                </div>
                <div className="h-px my-2" style={{ background: 'var(--dare-line)' }} />
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">Oura</p>
                    <p className="text-xs dare-muted">Optional wellness connection. Not used to settle a dare.</p>
                  </div>
                  <a href="/api/oura/start" className="dare-btn-ghost px-3" style={{ minHeight: 40 }}>Connect</a>
                </div>
              </div>

              <button type="button" onClick={handleSignOut} className="dare-btn-ghost w-full">Sign out</button>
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
