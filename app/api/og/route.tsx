import { ImageResponse } from 'next/og'
import { renderShareCard } from '@/lib/dare/share'
import { getRepo } from '@/lib/dare/runtime'
import { formatChf } from '@/lib/dare/money'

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
        result = dare.status === 'paid_out' ? 'Verified and paid' : dare.status === 'completed' ? 'Verified' : dare.status === 'refunded' ? 'Refunded' : dare.status === 'failed' ? 'Missed' : dare.status === 'accepted' ? 'Dare accepted' : 'Bounty live'
        const bounty = await getRepo().sumCaptured(dare.id)
        amountLabel = bounty > 0 ? formatChf(bounty) : dare.mode === 'solo' ? 'Solo' : 'Unfunded'
      }
    } catch {
      // Keep the fallback card if the store is unavailable.
    }
  }
  if (format === 'story') {
    return new ImageResponse(
      (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#07060d', color: '#fff', padding: 72, fontFamily: 'sans-serif' }}>
          <div style={{ display: 'flex', fontSize: 28, letterSpacing: 8, color: '#c9c2ff' }}>DARE</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 28, color: '#7dffe0', marginBottom: 18 }}>{result}</div>
            <div style={{ display: 'flex', fontSize: 72, lineHeight: 1.05 }}>{title}</div>
            <div style={{ display: 'flex', fontSize: 36, marginTop: 24, color: '#c4bdd6' }}>{amountLabel}</div>
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#c4bdd6' }}>The doer never pays.</div>
        </div>
      ),
      { width: 1080, height: 1920 },
    )
  }
  const svg = renderShareCard({ title, result, amountLabel })
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=60',
    },
  })
}
