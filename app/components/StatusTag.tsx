import { statusCopy } from '@/lib/dare/ui'

export default function StatusTag({ status }: { status: string }) {
  const copy = statusCopy(status)
  const tone = copy.tone === 'live' ? 'dare-status-live' : copy.tone === 'won' ? 'dare-status-won' : copy.tone === 'missed' ? 'dare-status-missed' : ''
  return (
    <span className={`dare-status ${tone}`}>
      {copy.tone === 'live' ? '● ' : ''}{copy.word}
    </span>
  )
}
