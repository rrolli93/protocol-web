import { ImageResponse } from 'next/og'
import { getRepo } from '@/lib/dare/runtime'
import { formatChf } from '@/lib/dare/money'
import { ogFonts } from '@/lib/dare/og-fonts'
import { LandscapeShareCard, StoryShareCard } from '@/lib/dare/og-card'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const id = url.searchParams.get('dare')
  const format = url.searchParams.get('format')
  let title = url.searchParams.get('title') ?? 'A dare'
  let result = url.searchParams.get('result') ?? 'Open'
  let amountLabel = url.searchParams.get('amount') ?? 'CHF'
  if (id) {
    try {
      const dare = await getRepo().getDare(id)
      if (dare && dare.status !== 'draft') {
        title = dare.title
        result = dare.status === 'paid_out' ? 'VERIFIED' : dare.status === 'completed' ? 'VERIFIED' : dare.status === 'refunded' ? 'REFUNDED' : dare.status === 'failed' ? 'MISSED' : dare.status === 'accepted' ? 'LIVE' : 'LIVE'
        const bounty = await getRepo().sumCaptured(dare.id)
        amountLabel = bounty > 0 ? formatChf(bounty) : dare.mode === 'solo' ? 'Solo' : 'Unfunded'
      }
    } catch {
      // Keep the fallback card if the store is unavailable.
    }
  }
  const fonts = await ogFonts()
  if (format === 'story') {
    return new ImageResponse(
      <StoryShareCard title={title} result={result} amountLabel={amountLabel} />,
      { width: 1080, height: 1920, fonts },
    )
  }
  return new ImageResponse(
    <LandscapeShareCard title={title} result={result} amountLabel={amountLabel} />,
    { width: 1200, height: 630, fonts },
  )
}
