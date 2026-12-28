import Link from 'next/link'
import { getRepo } from '@/lib/dare/runtime'
import { formatChf } from '@/lib/dare/money'

export default async function ReplayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const repo = getRepo()
  const dare = await repo.getDare(id)
  if (!dare || dare.status === 'draft') {
    return <main className="dare-page px-4 py-16 text-center">Replay not found.</main>
  }
  const proofs = await repo.listProofs(id)
  const proof = proofs.find((row) => row.isPublic)
  const bounty = await repo.sumCaptured(id)
  const doer = dare.doerId ? await repo.getUser(dare.doerId) : null
  if (!proof || (dare.status !== 'completed' && dare.status !== 'paid_out')) {
    return (
      <main className="dare-page px-4 py-16 text-center">
        <p className="dare-kicker">Replay</p>
        <h1 className="font-display text-3xl mt-2" style={{ color: '#fff' }}>This replay is private.</h1>
        <Link href={`/dare/${id}/invite`} className="dare-btn inline-block mt-6 px-5 py-3">Open the dare</Link>
      </main>
    )
  }
  return (
    <main className="dare-page px-4 py-10">
      <div className="max-w-lg mx-auto">
        <Link href="/" className="font-display text-lg font-extrabold" style={{ color: '#fff' }}>DARE</Link>
        <p className="dare-kicker mt-6">Verified proof</p>
        <h1 className="font-display text-4xl mt-2 mb-2" style={{ color: '#fff' }}>{dare.title}</h1>
        <p className="text-sm mb-4" style={{ color: '#c4bdd6' }}>
          {doer ? `@${doer.handle}` : 'Doer'} finished this dare{bounty ? ` · ${formatChf(bounty)}` : ''}.
        </p>
        <video className="w-full rounded-[28px] bg-black aspect-[9/16] object-cover mb-4" controls playsInline src={`/api/proofs/${proof.id}/media`} />
        <Link href={`/create`} className="dare-btn w-full py-3 text-center block">Dare {doer ? `@${doer.handle}` : 'someone'} next</Link>
        <Link href={`/dare/${id}/invite`} className="dare-btn-ghost w-full py-3 text-center block mt-2">Open the invite</Link>
      </div>
    </main>
  )
}
