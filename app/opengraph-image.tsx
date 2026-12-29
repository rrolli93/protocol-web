import { ImageResponse } from 'next/og'
import { ogFonts } from '@/lib/dare/og-fonts'
import { LandscapeShareCard } from '@/lib/dare/og-card'

export const alt = 'Dare — friends fund the challenge'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  const fonts = await ogFonts()
  return new ImageResponse(
    <LandscapeShareCard title="Put money on a friend." result="LIVE" amountLabel="The doer pays CHF 0" kicker="FRIEND-FUNDED" />,
    { ...size, fonts },
  )
}
