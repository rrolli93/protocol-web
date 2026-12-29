import { ImageResponse } from 'next/og'
import { formatChf } from '@/lib/dare/money'
import { getRepo } from '@/lib/dare/runtime'
import { ogFonts } from '@/lib/dare/og-fonts'
import { LandscapeShareCard } from '@/lib/dare/og-card'

export const alt = 'Dare'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let title = 'A dare'
  let result = 'LIVE'
  let amount = 'Open bounty'
  try {
    const repo = getRepo()
    const dare = await repo.getDare(id)
    if (dare) {
      title = dare.title
      const bounty = await repo.sumCaptured(dare.id)
      amount = bounty > 0 ? formatChf(bounty) : 'Open bounty'
      result = dare.status === 'paid_out' || dare.status === 'completed' ? 'VERIFIED' : dare.status === 'refunded' ? 'REFUNDED' : dare.status === 'failed' ? 'MISSED' : 'LIVE'
    }
  } catch {
    // Preview still renders if the store is unavailable.
  }
  const fonts = await ogFonts()
  return new ImageResponse(
    <LandscapeShareCard title={title} result={result} amountLabel={amount} />,
    { ...size, fonts },
  )
}
