import Link from 'next/link'
import { getRepo } from '@/lib/dare/runtime'
import { formatChf } from '@/lib/dare/money'
import Wordmark from '@/app/components/Wordmark'

export default async function ReplayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const repo = getRepo()
  const dare = await repo.getDare(id)
  if (!dare || dare.status === 'draft') {
    return <main className="dare-page px-5 py-16 text-center">Replay not found.</main>
  }
  const proofs = await repo.listProofs(id)
  const proof = proofs.find((row) => row.isPublic)
  const bounty = await repo.sumCaptured(id)
  const doer = dare.doerId ? await repo.getUser(dare.doerId) : null
  if (!proof || (dare.status !== 'completed' && dare.status !== 'paid_out')) {
    return (
      <main className="dare-page px-5 py-16 text-center">
        <Wordmark />
        <h1 className="dare-page-h1 mt-8">This replay is private.</h1>
        <Link href={`/dare/${id}/invite`} className="dare-btn inline-flex mt-6 px-5">Open the dare</Link>
      </main>
    )
  }
  return (
    <main className="dare-page-cinema min-h-[100dvh] px-4 py-6">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-4">
          <Wordmark cinema />
          <span className="dare-stamp dare-stamp-won">VERIFIED</span>
        </div>
        <video className="w-full bg-[var(--dare-cinema)] aspect-[9/16] object-cover mb-4" style={{ borderRadius: 12 }} controls playsInline src={`/api/proofs/${proof.id}/media`} />
        <h1 className="font-display text-4xl uppercase text-white">{dare.title}</h1>
        <p className="font-nums text-3xl mt-2" style={{ color: 'var(--dare-signal)' }}>{bounty ? formatChf(bounty) : 'Open bounty'}</p>
        <p className="text-sm mt-2" style={{ color: '#C8C6BE' }}>{doer ? `@${doer.handle}` : 'Doer'}</p>
        <Link href="/create" className="dare-btn w-full mt-5">Dare someone else →</Link>
        <Link href={`/dare/${id}/invite`} className="dare-btn-ghost w-full mt-2" style={{ color: '#fff', borderColor: '#fff', background: 'transparent' }}>Share replay</Link>
      </div>
    </main>
  )
}
