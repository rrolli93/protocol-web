import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { getRepo } from '@/lib/dare/runtime'
import { shareText } from '@/lib/dare/share'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  try {
    const repo = getRepo()
    const dare = await repo.getDare(id)
    if (!dare) return { title: 'Dare replay' }
    const bounty = await repo.sumCaptured(dare.id)
    const copy = shareText({ title: dare.title, bountyCents: bounty, status: dare.status })
    return {
      title: `${copy.title} · replay`,
      description: copy.description,
      openGraph: { title: copy.title, description: copy.description, type: 'video.other' },
      twitter: { card: 'summary_large_image', title: copy.title, description: copy.description },
    }
  } catch {
    return { title: 'Dare replay' }
  }
}

export default function ReplayLayout({ children }: { children: ReactNode }) {
  return children
}
