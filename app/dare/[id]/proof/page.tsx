'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import AuthGuard from '@/app/components/AuthGuard'

const MAX_SECONDS = 90

function pickMimeType(): string {
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ]
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return ''
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
}

export default function ProofPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = params.id
  const [phrase, setPhrase] = useState<{ codeWord: string; gesture: string } | null>(null)
  const [fixtures, setFixtures] = useState(false)
  const [fixture, setFixture] = useState('')
  const [error, setError] = useState('')
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [startedAt, setStartedAt] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [makePublic, setMakePublic] = useState(false)
  const recorder = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const previewRef = useRef<HTMLVideoElement | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    fetch('/api/config').then((response) => response.json()).then((body) => setFixtures(Boolean(body.aiFixtures))).catch(() => {})
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      if (timer.current) window.clearInterval(timer.current)
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function stop() {
    if (timer.current) window.clearInterval(timer.current)
    recorder.current?.stop()
    setRecording(false)
  }

  async function begin(nextFacing = facing) {
    setError('')
    setBlob(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    const issued = await fetch(`/api/dares/${id}/proof-challenge`, { method: 'POST' })
    const body = await issued.json()
    if (!issued.ok) {
      setError(body.error ?? 'Could not start')
      return
    }
    setPhrase(body)
    streamRef.current?.getTracks().forEach((track) => track.stop())
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode: nextFacing, width: { ideal: 720 }, height: { ideal: 1280 } },
      })
    } catch {
      setError('Camera access is required. Allow the camera in Safari or Chrome, then try again.')
      return
    }
    streamRef.current = stream
    if (videoRef.current) {
      videoRef.current.srcObject = stream
      videoRef.current.muted = true
      await videoRef.current.play()
    }
    const mimeType = pickMimeType()
    const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
    const chunks: Blob[] = []
    rec.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
    rec.onstop = () => {
      const type = rec.mimeType || mimeType || 'video/mp4'
      const nextBlob = new Blob(chunks, { type })
      setBlob(nextBlob)
      setPreviewUrl(URL.createObjectURL(nextBlob))
      stream.getTracks().forEach((track) => track.stop())
      if (videoRef.current) videoRef.current.srcObject = null
    }
    rec.start(1000)
    recorder.current = rec
    const started = Date.now()
    setStartedAt(started)
    setElapsed(0)
    setRecording(true)
    timer.current = window.setInterval(() => {
      const seconds = Math.round((Date.now() - started) / 1000)
      setElapsed(seconds)
      if (seconds >= MAX_SECONDS) stop()
    }, 500)
  }

  async function upload(file: Blob) {
    if (!phrase) {
      setError('Show the code word before submitting')
      return
    }
    if (file.size > 80 * 1024 * 1024) {
      setError('That clip is over 80 MB.')
      return
    }
    setUploading(true)
    const ext = file.type.includes('mp4') ? 'mp4' : 'webm'
    const form = new FormData()
    form.set('video', file, `proof.${ext}`)
    form.set('codeWord', phrase.codeWord)
    form.set('capture', 'camera')
    form.set('mimeType', file.type || 'video/webm')
    form.set('makePublic', makePublic ? 'true' : 'false')
    form.set('durationS', String(Math.max(1, Math.min(MAX_SECONDS, Math.round((Date.now() - (startedAt || Date.now())) / 1000)))))
    if (fixture) form.set('fixture', fixture)
    const response = await fetch(`/api/dares/${id}/proof`, { method: 'POST', body: form })
    const body = await response.json()
    setUploading(false)
    if (!response.ok) {
      setError(body.error ?? 'Upload failed')
      return
    }
    router.push(`/dare/${id}`)
  }

  return (
    <AuthGuard>
      <div className="dare-page">
        <div className="max-w-lg mx-auto px-4 py-6">
          <p className="dare-kicker">Proof studio</p>
          <h1 className="font-display text-4xl mt-2 mb-2" style={{ color: '#fff' }}>Record the dare</h1>
          <p className="text-sm mb-4" style={{ color: '#c4bdd6' }}>
            Live camera only. The code word appears when recording starts. Clips stop at {MAX_SECONDS} seconds. Gallery uploads are not accepted.
          </p>
          {phrase && (
            <div className="dare-card p-4 mb-4">
              <p className="dare-kicker">Say this in the first 10 seconds</p>
              <p className="text-2xl font-bold mt-1" style={{ color: '#ffffff' }}>{phrase.codeWord}</p>
              <p className="text-sm mt-2" style={{ color: '#7dffe0' }}>{phrase.gesture}</p>
            </div>
          )}
          <div className="relative mb-4 overflow-hidden rounded-[28px] bg-black aspect-[9/16] max-h-[70vh] mx-auto">
            {!blob && <video ref={videoRef} muted playsInline autoPlay className="w-full h-full object-cover" />}
            {previewUrl && <video ref={previewRef} src={previewUrl} controls playsInline className="w-full h-full object-cover" />}
            {recording && (
              <div className="absolute top-3 left-3 right-3 flex justify-between text-xs" style={{ color: '#fff' }}>
                <span className="dare-pill">REC {elapsed}s</span>
                <span>{MAX_SECONDS}s max</span>
              </div>
            )}
          </div>
          {error && <p className="text-sm mb-3" style={{ color: '#ffb4bc' }}>{error}</p>}
          <div className="flex flex-col gap-3">
            {!recording && !blob && (
              <button type="button" onClick={() => begin(facing)} className="dare-btn w-full py-4">Start camera</button>
            )}
            {!recording && !blob && (
              <button type="button" onClick={() => { const next = facing === 'environment' ? 'user' : 'environment'; setFacing(next) }} className="dare-btn-ghost w-full py-3 text-sm">
                Camera: {facing === 'environment' ? 'back' : 'front'}
              </button>
            )}
            {recording && (
              <button type="button" onClick={stop} className="dare-btn w-full py-4" style={{ background: '#ff6b7a' }}>Stop</button>
            )}
            {blob && (
              <>
                <label className="flex items-center gap-2 text-sm" style={{ color: '#f6f3ff' }}>
                  <input type="checkbox" checked={makePublic} onChange={(event) => setMakePublic(event.target.checked)} />
                  After verification, allow a public replay of this clip
                </label>
                <button type="button" disabled={uploading} onClick={() => upload(blob)} className="dare-btn-mint w-full py-4">
                  {uploading ? 'Submitting…' : 'Submit this clip'}
                </button>
                <button type="button" onClick={() => begin(facing)} className="dare-btn-ghost w-full py-3">Retake</button>
              </>
            )}
          </div>
          {fixtures && (
            <label className="block mt-4 text-xs" style={{ color: '#c4bdd6' }}>
              Dev fixture
              <select value={fixture} onChange={(event) => setFixture(event.target.value)} className="ml-2 bg-transparent">
                <option value="">queue (default)</option>
                <option value="pass">pass</option>
                <option value="fail">fail</option>
                <option value="unsure">unsure</option>
                <option value="injection">injection</option>
              </select>
            </label>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}
