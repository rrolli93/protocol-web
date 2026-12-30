export function statusCopy(status: string): { word: string; tone: 'live' | 'won' | 'missed' | 'neutral' } {
  switch (status) {
    case 'open':
      return { word: 'Open', tone: 'live' }
    case 'accepted':
      return { word: 'Live', tone: 'live' }
    case 'proof_submitted':
    case 'in_review':
      return { word: 'In review', tone: 'live' }
    case 'completed':
      return { word: 'Verified', tone: 'won' }
    case 'paid_out':
      return { word: 'Paid', tone: 'won' }
    case 'failed':
      return { word: 'Missed', tone: 'missed' }
    case 'refunded':
      return { word: 'Refunded', tone: 'missed' }
    case 'cancelled':
      return { word: 'Cancelled', tone: 'missed' }
    case 'draft':
      return { word: 'Draft', tone: 'neutral' }
    default:
      return { word: 'Live', tone: 'live' }
  }
}

export function formatCountdown(deadlineAt: string, now = Date.now()): string {
  const end = new Date(deadlineAt).getTime()
  if (Number.isNaN(end)) return '—'
  const delta = Math.max(0, end - now)
  const total = Math.floor(delta / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (hours >= 48) {
    const days = Math.floor(hours / 24)
    return `${days}d ${hours % 24}h left`
  }
  return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`
}

export function isWonStatus(status: string): boolean {
  return status === 'completed' || status === 'paid_out'
}

export function formatSettledStamp(at: string): string {
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return 'SETTLED'
  const stamp = date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).replace(',', '')
  return `SETTLED ${stamp}`
}

export function formatTicketClock(status: string, deadlineAt: string, now = Date.now()): string {
  if (isWonStatus(status)) return formatSettledStamp(deadlineAt)
  return formatCountdown(deadlineAt, now)
}

export function formatChfAmount(cents: number): string {
  if (!cents) return 'Free'
  return `CHF ${Math.round(cents / 100)}`
}

export function proofReviewLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Waiting for review'
    case 'approved':
      return 'Approved'
    case 'rejected':
      return 'Not accepted'
    case 'none':
      return 'Checked'
    default:
      return 'Proof submitted'
  }
}

export function proofReviewNotice(bountyCents: number): string {
  if (bountyCents > 0) {
    return 'Proof is in review. A person checks paid video claims, usually within a day.'
  }
  return 'Proof is in review. A person checks the video, usually within a day.'
}

export function needsAction(status: string): boolean {
  return status === 'open' || status === 'accepted' || status === 'proof_submitted' || status === 'in_review'
}

export function isSettled(status: string): boolean {
  return status === 'completed' || status === 'paid_out' || status === 'failed' || status === 'refunded' || status === 'cancelled'
}
