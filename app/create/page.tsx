'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AuthGuard from '@/app/components/AuthGuard'
import { welcomePath } from '@/lib/dare/auth-google'
import { deadlineFromHours } from '@/lib/dare/deadline'

const TEMPLATES = [
  { key: 'pushups', category: 'fitness', title: '100 push-ups', rules: '100 push-ups in one unbroken set, full body in frame.', framing: 'Full body in frame, one continuous take', proof: 'Live camera proof' },
  { key: 'run', category: 'fitness', title: '5 km run', rules: 'Run 5 km outdoors in one session. Film the start, the finish, and a landmark.', framing: 'Show the route start and finish', proof: 'Start + finish proof' },
  { key: 'plank', category: 'fitness', title: '3-minute plank', rules: 'Hold a straight plank for 3 minutes without dropping.', framing: 'Side view, full body in frame', proof: 'Live camera proof' },
  { key: 'handstand', category: 'skills', title: '10-second handstand', rules: 'Hold a freestanding handstand for 10 seconds.', framing: 'Full body in frame, one continuous take', proof: 'Live camera proof' },
  { key: 'pages', category: 'habits', title: 'Read 20 pages', rules: 'Read 20 pages of a paper book out loud on camera.', framing: 'Face and book in frame', proof: 'Live camera proof' },
] as const

const DEADLINES = [
  { hours: 24, label: '24h' },
  { hours: 48, label: '48h' },
  { hours: 24 * 7, label: '7 days' },
] as const

function CreateInner() {
  const router = useRouter()
  const search = useSearchParams()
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
  const [selected, setSelected] = useState<string>('')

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
    const preset = search.get('preset')
    const match = TEMPLATES.find((template) => template.key === preset)
    if (match) applyTemplate(match)
  }, [search])

  function applyTemplate(template: typeof TEMPLATES[number]) {
    setSelected(template.key)
    setCategory(template.category)
    setTitle(template.title)
    setRules(template.rules)
    setFraming(template.framing)
    setStep(1)
  }

  async function publish() {
    setLoading(true)
    setError('')
    const deadlineAt = deadlineFromHours(deadlineHours)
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
    if (response.status === 403 && String(body.error ?? '').includes('18')) {
      window.location.href = welcomePath('/create')
      return
    }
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
        setStep(2)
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
    setStep(2)
  }

  async function share(kind: 'whatsapp' | 'native' | 'copy') {
    const url = `${window.location.origin}${sharePath}`
    if (kind === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(`The doer never pays. ${url}`)}`, '_blank', 'noopener,noreferrer')
      return
    }
    if (kind === 'native' && navigator.share) {
      await navigator.share({ title: title || 'Dare', text: 'The doer never pays.', url }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <AuthGuard>
      <div className="dare-page">
        <div className="dare-shell-narrow py-6 pb-28">
          <div className="flex items-center justify-between gap-3 mb-4">
            <button type="button" className="dare-link text-sm" onClick={() => step === 0 ? router.push('/dashboard') : setStep(Math.max(0, step - 1))}>Back</button>
            <p className="text-sm font-semibold">{step === 0 ? 'Template' : step === 1 ? 'Details' : 'Share'}</p>
          </div>
          {step < 2 && (
            <div className="dare-steps mb-5" aria-hidden>
              <span className={step >= 0 ? 'is-on' : ''} />
              <span className={step >= 1 ? 'is-on' : ''} />
              <span className={step >= 2 ? 'is-on' : ''} />
            </div>
          )}

          {step === 0 && (
            <>
              <h1 className="dare-page-h1 mb-4">New dare</h1>
              <div className="dare-segment mb-5" role="group" aria-label="Dare mode">
                <button type="button" aria-pressed={mode === 'funded' && !creatorIsDoer} onClick={() => { setMode('funded'); setCreatorIsDoer(false) }}>Dare a friend</button>
                <button type="button" aria-pressed={mode === 'funded' && creatorIsDoer} onClick={() => { setMode('funded'); setCreatorIsDoer(true) }}>I will do it</button>
                <button type="button" aria-pressed={mode === 'solo'} onClick={() => { setMode('solo'); setCreatorIsDoer(true) }}>Solo promise</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {TEMPLATES.map((template) => (
                  <button
                    type="button"
                    key={template.key}
                    onClick={() => applyTemplate(template)}
                    className="dare-card dare-card-link p-4 text-left"
                    style={selected === template.key ? { border: '2px solid var(--dare-ink)', boxShadow: '4px 4px 0 var(--dare-ink)' } : undefined}
                  >
                    <span className="dare-kicker">{template.category}</span>
                    <p className="dare-card-title mt-3">{template.title}</p>
                    <p className="text-sm mt-2 dare-muted">{template.proof}</p>
                    {selected === template.key && <span className="dare-kicker mt-3">Selected</span>}
                  </button>
                ))}
                <button type="button" onClick={() => { setSelected('custom'); setTitle(''); setRules(''); setStep(1) }} className="dare-card dare-card-link p-4 text-left">
                  <span className="dare-kicker">Custom</span>
                  <p className="dare-card-title mt-3">Write my own</p>
                  <p className="text-sm mt-2 dare-muted">Set the rules yourself.</p>
                </button>
              </div>
            </>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-3">
              <h1 className="dare-page-h1 mb-2">Details</h1>
              <label className="text-sm font-semibold" htmlFor="dare-title">Title</label>
              <input id="dare-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="100 push-ups" maxLength={80} className="dare-input" />
              <label className="text-sm font-semibold" htmlFor="dare-rules">What counts as done</label>
              <textarea id="dare-rules" value={rules} onChange={(event) => setRules(event.target.value)} placeholder="Be specific." rows={5} className="dare-input" />
              <label className="text-sm font-semibold" htmlFor="dare-frame">How the video should be framed</label>
              <input id="dare-frame" value={framing} onChange={(event) => setFraming(event.target.value)} className="dare-input" />
              <p className="text-sm font-semibold">Deadline</p>
              <div className="grid grid-cols-3 gap-2">
                {DEADLINES.map((item) => (
                  <button type="button" key={item.hours} onClick={() => setDeadlineHours(item.hours)} className={deadlineHours === item.hours ? 'dare-btn' : 'dare-btn-ghost'} style={{ minHeight: 48 }}>
                    {item.label}
                  </button>
                ))}
              </div>
              {mode === 'funded' && (
                <label className="flex items-center gap-2 text-sm">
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
                  <p className="text-sm font-semibold">Optional pledge</p>
                  <p className="dare-bounty">CHF {pledge / 100}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, minBounty, 5000, 10000].filter((cents, index, list) => list.indexOf(cents) === index).map((cents) => (
                      <button type="button" key={cents} onClick={() => setPledge(cents)} className={pledge === cents ? 'dare-btn' : 'dare-btn-ghost'} style={{ minHeight: 48, fontSize: 14 }}>
                        {cents === 0 ? 'Free' : `CHF ${cents / 100}`}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {error && <p className="text-sm dare-error" role="alert">{error}</p>}
            </div>
          )}

          {step === 2 && (
            <div className="dare-ticket p-5">
              <span className="dare-status dare-status-live">● LIVE</span>
              <h2 className="dare-card-title mt-3">Dare is live</h2>
              <p className="dare-card-title mt-3">{title}</p>
              <p className="text-sm mt-3 dare-muted">Share the invite. Friends can open it without an account.</p>
              {error && <p className="text-sm mt-3 dare-error">{error}</p>}
              <img alt="Bounty card" src={`/api/og?dare=${sharePath.split('/')[2]}&format=story`} className="w-40 mx-auto mt-4" style={{ borderRadius: 12 }} />
              <div className="dare-perforation" aria-hidden>
                <span className="dare-notch-left" />
                <span className="dare-notch-right" />
              </div>
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => share('whatsapp')} className="dare-btn w-full">Share to WhatsApp</button>
                <button type="button" onClick={() => share('native')} className="dare-btn-ghost w-full">Share…</button>
                <button type="button" onClick={() => share('copy')} className="dare-btn-ghost w-full">{copied ? 'Copied' : 'Copy link'}</button>
                <button type="button" onClick={() => router.push(sharePath)} className="dare-btn-ghost w-full">Open the invite</button>
              </div>
            </div>
          )}
        </div>
        {step === 1 && (
          <div className="dare-dock">
            <button type="button" onClick={() => setStep(0)} className="dare-btn-ghost">Back</button>
            <button type="button" disabled={title.trim().length < 3 || rules.trim().length < 10 || loading} onClick={publish} className="dare-btn">
              {loading ? 'Saving…' : 'Create dare'}
            </button>
          </div>
        )}
      </div>
    </AuthGuard>
  )
}

export default function CreatePage() {
  return <Suspense><CreateInner /></Suspense>
}
