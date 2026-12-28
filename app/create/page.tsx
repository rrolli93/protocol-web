'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthGuard from '@/app/components/AuthGuard'

const TEMPLATES = [
  { key: 'pushups', category: 'fitness', title: '100 push-ups', rules: '100 push-ups in one unbroken set, full body in frame.', framing: 'Full body in frame, one continuous take' },
  { key: 'run', category: 'fitness', title: '5 km run', rules: 'Run 5 km outdoors in one session. Film the start, the finish, and a landmark.', framing: 'Show the route start and finish' },
  { key: 'plank', category: 'fitness', title: '3-minute plank', rules: 'Hold a straight plank for 3 minutes without dropping.', framing: 'Side view, full body in frame' },
  { key: 'handstand', category: 'skills', title: '10-second handstand', rules: 'Hold a freestanding handstand for 10 seconds.', framing: 'Full body in frame, one continuous take' },
  { key: 'pages', category: 'habits', title: 'Read 20 pages', rules: 'Read 20 pages of a paper book out loud on camera.', framing: 'Face and book in frame' },
] as const

const DEADLINES = [
  { hours: 24, label: '24 hours' },
  { hours: 48, label: '48 hours' },
  { hours: 24 * 7, label: '7 days' },
] as const

export default function CreatePage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'funded' | 'solo'>('funded')
  const [category, setCategory] = useState('fitness')
  const [title, setTitle] = useState('')
  const [rules, setRules] = useState('')
  const [framing, setFraming] = useState('Full body in frame, one continuous take')
  const [creatorIsDoer, setCreatorIsDoer] = useState(false)
  const [deadlineHours, setDeadlineHours] = useState(48)
  const [charityId, setCharityId] = useState('')
  const [missToCharity, setMissToCharity] = useState(false)
  const [charities, setCharities] = useState<Array<{ id: string; name: string }>>([])
  const [pledge, setPledge] = useState(0)
  const [minBounty, setMinBounty] = useState(2000)
  const [paidMode, setPaidMode] = useState(false)
  const [simulated, setSimulated] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sharePath, setSharePath] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetch('/api/config').then((response) => response.json()).then((body) => {
      setPaidMode(Boolean(body.paidMode))
      setSimulated(Boolean(body.simulatedPayments))
      if (body.fees?.minBountyCents) setMinBounty(body.fees.minBountyCents)
    }).catch(() => {})
    fetch('/api/charities').then((response) => response.json()).then((body) => {
      setCharities(body.charities ?? [])
      if (body.charities?.[0]) setCharityId(body.charities[0].id)
    }).catch(() => {})
  }, [])

  function applyTemplate(template: typeof TEMPLATES[number]) {
    setCategory(template.category)
    setTitle(template.title)
    setRules(template.rules)
    setFraming(template.framing)
    setStep(2)
  }

  async function publish() {
    setLoading(true)
    setError('')
    const deadlineAt = new Date(Date.now() + deadlineHours * 60 * 60 * 1000).toISOString()
    const response = await fetch('/api/dares', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title,
        rules,
        category,
        mode,
        deadlineAt,
        framing,
        creatorIsDoer: mode === 'funded' ? creatorIsDoer : true,
        charityId: mode === 'solo' || missToCharity ? charityId : null,
        failOutcome: mode === 'funded' && missToCharity ? 'charity' : 'refund',
        pledgeCents: mode === 'solo' && pledge > 0 ? pledge : null,
      }),
    })
    const body = await response.json()
    setLoading(false)
    if (!response.ok) {
      setError(body.error ?? 'Could not create the dare')
      return
    }
    if (mode === 'solo' && pledge > 0 && (paidMode || simulated)) {
      const checkout = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ dareId: body.dare.id, amountCents: pledge }),
      })
      const session = await checkout.json()
      if (!checkout.ok) {
        setError(session.error ?? 'Dare created, but the pledge checkout failed')
        setSharePath(body.sharePath)
        setStep(4)
        return
      }
      window.location.href = session.url
      return
    }
    if (mode === 'funded' && !creatorIsDoer && (paidMode || simulated)) {
      window.location.href = `${body.sharePath}?fund=1`
      return
    }
    setSharePath(body.sharePath)
    setStep(4)
  }

  async function share() {
    const url = `${window.location.origin}${sharePath}`
    if (navigator.share) {
      await navigator.share({ title: title || 'Dare', text: 'The doer never pays.', url }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const labels = ['Start', 'Template', 'Details', 'Share']

  return (
    <AuthGuard>
      <div className="dare-page">
        <div className="max-w-lg mx-auto px-4 py-8">
          <p className="dare-kicker">New dare</p>
          <h1 className="font-display text-4xl mt-2 mb-2" style={{ color: '#fff' }}>Create a dare</h1>
          <p className="text-sm mb-5" style={{ color: '#c4bdd6' }}>
            Pick a template, set a deadline, and share the invite. The person doing it puts in no money.
          </p>
          {step < 4 && (
            <ol className="flex gap-2 mb-6" aria-label="Steps">
              {labels.map((label, index) => (
                <li key={label} className="flex-1">
                  <div className="h-1 rounded-full mb-1" style={{ background: index <= step ? 'linear-gradient(90deg,#b1a6ff,#3dffb0)' : 'rgba(255,255,255,0.08)' }} />
                  <span className="text-[11px]" style={{ color: index === step ? '#fff' : '#9d96b4' }}>{label}</span>
                </li>
              ))}
            </ol>
          )}

          {step === 0 && (
            <div className="flex flex-col gap-3">
              <button type="button" onClick={() => { setMode('funded'); setCreatorIsDoer(false); setStep(1) }} className="dare-card dare-card-link p-5 text-left">
                <p className="font-display text-2xl" style={{ color: '#fff' }}>Dare a friend</p>
                <p className="text-sm mt-1" style={{ color: '#c4bdd6' }}>They do the challenge. You or another friend can fund the bounty. The doer never pays.</p>
              </button>
              <button type="button" onClick={() => { setMode('funded'); setCreatorIsDoer(true); setStep(1) }} className="dare-card dare-card-link p-5 text-left">
                <p className="font-display text-2xl" style={{ color: '#fff' }}>I will do it</p>
                <p className="text-sm mt-1" style={{ color: '#c4bdd6' }}>You take the dare. Share the link so a friend can fund it.</p>
              </button>
              <button type="button" onClick={() => { setMode('solo'); setCreatorIsDoer(true); setStep(1) }} className="dare-card dare-card-link p-5 text-left">
                <p className="font-display text-2xl" style={{ color: '#fff' }}>Solo promise</p>
                <p className="text-sm mt-1" style={{ color: '#c4bdd6' }}>A free personal dare, or an optional pledge from CHF {minBounty / 100}.</p>
              </button>
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-3">
              {TEMPLATES.map((template) => (
                <button type="button" key={template.key} onClick={() => applyTemplate(template)} className="dare-card dare-card-link p-4 text-left">
                  <p className="font-display text-xl" style={{ color: '#fff' }}>{template.title}</p>
                  <p className="text-sm mt-1" style={{ color: '#c4bdd6' }}>{template.rules}</p>
                </button>
              ))}
              <button type="button" onClick={() => setStep(2)} className="dare-btn-ghost w-full py-3">Write my own</button>
              <button type="button" onClick={() => setStep(0)} className="dare-btn-ghost w-full py-3">Back</button>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-3">
              <label className="dare-kicker" htmlFor="dare-title">Title</label>
              <input id="dare-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="100 push-ups" maxLength={80} className="dare-input" />
              <label className="dare-kicker" htmlFor="dare-rules">What counts as done</label>
              <textarea id="dare-rules" value={rules} onChange={(event) => setRules(event.target.value)} placeholder="Be specific." rows={5} className="dare-input" />
              <label className="dare-kicker" htmlFor="dare-frame">How the video should be framed</label>
              <input id="dare-frame" value={framing} onChange={(event) => setFraming(event.target.value)} className="dare-input" />
              <p className="dare-kicker">Deadline</p>
              <div className="grid grid-cols-3 gap-2">
                {DEADLINES.map((item) => (
                  <button type="button" key={item.hours} onClick={() => setDeadlineHours(item.hours)} className={deadlineHours === item.hours ? 'dare-btn py-3 text-sm' : 'dare-btn-ghost py-3 text-sm'}>
                    {item.label}
                  </button>
                ))}
              </div>
              {mode === 'funded' && (
                <label className="flex items-center gap-2 text-sm" style={{ color: '#f6f3ff' }}>
                  <input type="checkbox" checked={missToCharity} onChange={(event) => setMissToCharity(event.target.checked)} />
                  If the dare is missed, mark the bounty for charity instead of a refund
                </label>
              )}
              {(mode === 'solo' || missToCharity) && (
                <select value={charityId} onChange={(event) => setCharityId(event.target.value)} className="dare-input">
                  {charities.map((charity) => <option key={charity.id} value={charity.id}>{charity.name}</option>)}
                </select>
              )}
              {mode === 'solo' && (
                <>
                  <p className="dare-kicker">Optional pledge</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, minBounty, 5000, 10000].filter((cents, index, list) => list.indexOf(cents) === index).map((cents) => (
                      <button type="button" key={cents} onClick={() => setPledge(cents)} className={pledge === cents ? 'dare-btn py-3 text-sm' : 'dare-btn-ghost py-3 text-sm'}>
                        {cents === 0 ? 'Free' : `CHF ${cents / 100}`}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {error && <p className="text-sm" role="alert" style={{ color: '#ffb4bc' }}>{error}</p>}
              <button type="button" disabled={title.trim().length < 3 || rules.trim().length < 10 || loading} onClick={publish} className="dare-btn-mint w-full py-3">
                {loading ? 'Saving…' : 'Create dare'}
              </button>
              <button type="button" onClick={() => setStep(1)} className="dare-btn-ghost w-full py-3">Back</button>
            </div>
          )}

          {step === 4 && (
            <div className="dare-card text-center p-6">
              <div className="dare-orb" aria-hidden />
              <h2 className="font-display text-3xl mb-2" style={{ color: '#fff' }}>Dare is live</h2>
              <p className="text-sm mb-4" style={{ color: '#c4bdd6' }}>Share the invite. Friends can open it without an account.</p>
              {error && <p className="text-sm mb-3" style={{ color: '#ffb4bc' }}>{error}</p>}
              <img alt="Bounty card" src={`/api/og?dare=${sharePath.split('/')[2]}&format=story`} className="w-40 mx-auto rounded-2xl mb-4" />
              <div className="flex gap-2 mb-4">
                <input readOnly value={typeof window === 'undefined' ? sharePath : `${window.location.origin}${sharePath}`} className="dare-input flex-1 text-xs" />
                <button type="button" onClick={share} className="dare-btn px-4 text-sm">{copied ? 'Copied' : 'Share'}</button>
              </div>
              <button type="button" onClick={() => router.push(sharePath)} className="dare-btn w-full py-3">Open the invite</button>
            </div>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}
