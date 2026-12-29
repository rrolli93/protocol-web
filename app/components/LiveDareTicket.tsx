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
    frame: 'START + FINISH',
    code: 'NORTH GATE',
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
    frame: 'FULL BODY',
    code: 'HOLD LINE',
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
    frame: 'TIMER IN FRAME',
    code: 'COLD START',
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

const BADGE: Record<Stamp, { label: string; className: string }> = {
  live: { label: '● LIVE', className: 'dare-status dare-status-live' },
  won: { label: 'WON', className: 'dare-status dare-status-won' },
  missed: { label: 'MISSED', className: 'dare-status dare-status-missed' },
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
  const badge = BADGE[stamp]
  const won = stamp === 'won'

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
    <div className="dare-hero-ticket">
      <div className="dare-hero-chips">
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
        <div className="dare-ticket-body">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="dare-kicker">EXAMPLE</span>
            <span className={badge.className}>{badge.label}</span>
          </div>
          <p className="font-nums dare-ticket-count" aria-live="polite">{won ? 'SETTLED' : formatTick(remaining)}</p>
          <div className={`dare-media-panel dare-viewfinder ${preset.media}`}>
            <span className="dare-vf-corner dare-vf-tl" aria-hidden />
            <span className="dare-vf-corner dare-vf-tr" aria-hidden />
            <span className="dare-vf-corner dare-vf-bl" aria-hidden />
            <span className="dare-vf-corner dare-vf-br" aria-hidden />
            <div className="dare-vf-top">
              {won ? (
                <>
                  <span className="dare-vf-settled">SETTLED</span>
                  <span className="font-nums">01:30</span>
                </>
              ) : (
                <>
                  <span className="dare-vf-rec">REC</span>
                  <span className="font-nums">00:12 / 01:30</span>
                </>
              )}
            </div>
            <p className="dare-vf-frame">{preset.frame}</p>
            <div className="dare-vf-code">
              <span>CODE WORD</span>
              <strong className="font-code">{preset.code}</strong>
            </div>
          </div>
          <h2 className="dare-card-title mt-3">{preset.title}</h2>
          <p className="dare-muted text-sm mt-1">A friend dared a friend. Example ticket, not a real dare.</p>
          <div className="dare-ticket-money">
            <p className="dare-bounty dare-ticket-bounty">CHF {preset.bounty}</p>
            {won ? (
              <span className="dare-stamp dare-stamp-animate dare-stamp-won">PAID CHF {preset.bounty}</span>
            ) : (
              <span className="dare-tag dare-status">{preset.proof}</span>
            )}
          </div>
          {stamp === 'missed' && (
            <p className="mt-3">
              <span className="dare-stamp dare-stamp-animate dare-stamp-missed">REFUNDED</span>
            </p>
          )}
        </div>
        <div className="dare-perforation" aria-hidden>
          <span className="dare-notch-left" />
          <span className="dare-notch-right" />
        </div>
        <div className="dare-ticket-tabs">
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
