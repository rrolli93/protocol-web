'use client'

import { useEffect, useMemo, useState } from 'react'

const PRESETS = [
  {
    key: 'run',
    chip: 'Run 10K before 7 AM · CHF 50',
    title: 'Run 10K before 7 AM',
    bounty: 50,
    hours: 14,
    minutes: 22,
    proof: 'Start + finish proof',
    media: 'dare-media-run',
    panel: '10K · DAWN',
  },
  {
    key: 'pushups',
    chip: '100 push-ups unbroken · CHF 30',
    title: '100 push-ups unbroken',
    bounty: 30,
    hours: 23,
    minutes: 10,
    proof: 'Live camera proof',
    media: 'dare-media-pushups',
    panel: '100 · UNBROKEN',
  },
  {
    key: 'plunge',
    chip: 'Cold plunge 3 min · CHF 40',
    title: 'Cold plunge 3 min',
    bounty: 40,
    hours: 47,
    minutes: 5,
    proof: 'Live camera proof',
    media: 'dare-media-plunge',
    panel: '3 MIN · COLD',
  },
] as const

type Stamp = 'live' | 'won' | 'missed'

function formatTick(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds)
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`
}

export default function LiveDareTicket() {
  const [index, setIndex] = useState(0)
  const [stamp, setStamp] = useState<Stamp>('live')
  const [locked, setLocked] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const started = useMemo(() => Date.now(), [])
  const preset = PRESETS[index]
  const startSeconds = preset.hours * 3600 + preset.minutes * 60 + 9
  const elapsed = Math.floor((now - started) / 1000)
  const remaining = startSeconds - elapsed

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || locked) return
    const cycle = window.setInterval(() => {
      setIndex((current) => (current + 1) % PRESETS.length)
      setStamp('live')
    }, 5000)
    return () => window.clearInterval(cycle)
  }, [locked])

  function pick(next: number) {
    setLocked(true)
    setIndex(next)
    setStamp('live')
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        {PRESETS.map((item, itemIndex) => (
          <button
            key={item.key}
            type="button"
            className="dare-chip"
            aria-pressed={itemIndex === index}
            onClick={() => pick(itemIndex)}
          >
            {item.chip}
          </button>
        ))}
      </div>
      <article className="dare-ticket dare-ticket-featured" aria-label="Example live dare ticket">
        <div className="p-4 pb-2">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="dare-kicker">EXAMPLE</span>
            <span className="dare-status dare-status-live">● LIVE</span>
          </div>
          <p className="font-nums text-2xl mb-3" aria-live="polite">{formatTick(remaining)}</p>
          <div className={`dare-media-panel ${preset.media}`}>
            <p className="font-display text-4xl px-4 text-center">{preset.panel}</p>
            <span className="dare-kicker absolute left-3 bottom-3">CODE WORD · 1 TAKE</span>
          </div>
          <h2 className="dare-card-title mt-4">{preset.title}</h2>
          <p className="dare-muted text-sm mt-2">A friend dared a friend. Demo ticket, not a real dare.</p>
          <p className="dare-bounty mt-3">CHF {preset.bounty}</p>
          <p className="mt-2"><span className="dare-tag dare-status">{preset.proof}</span></p>
          {stamp !== 'live' && (
            <p className="mt-4">
              <span className={`dare-stamp dare-stamp-animate ${stamp === 'won' ? 'dare-stamp-won' : 'dare-stamp-missed'}`}>
                {stamp === 'won' ? `PAID CHF ${preset.bounty}` : 'REFUNDED'}
              </span>
            </p>
          )}
        </div>
        <div className="dare-perforation" aria-hidden>
          <span className="dare-notch-left" />
          <span className="dare-notch-right" />
        </div>
        <div className="grid grid-cols-3 gap-2 p-4 pt-1">
          {([
            ['live', 'Live'],
            ['won', 'Won'],
            ['missed', 'Missed'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="dare-chip"
              aria-pressed={stamp === key}
              onClick={() => { setLocked(true); setStamp(key) }}
            >
              {label}
            </button>
          ))}
        </div>
      </article>
    </div>
  )
}
