import { isUser, json, requireUser } from '@/lib/dare/http'
import { getRepo } from '@/lib/dare/runtime'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  if (!isUser(user)) return user
  const { id } = await context.params
  const repo = getRepo()
  const proof = await repo.getProof(id)
  if (!proof) return json({ error: 'Proof not found' }, 404)
  if (proof.doerId !== user.id) return json({ error: 'Only the doer can publish a replay' }, 403)
  const dare = await repo.getDare(proof.dareId)
  if (!dare) return json({ error: 'Dare not found' }, 404)
  if (dare.status !== 'completed' && dare.status !== 'paid_out') {
    return json({ error: 'A replay can be published after the dare is verified' }, 409)
  }
  const body = await request.json().catch(() => ({})) as { isPublic?: boolean }
  await repo.updateProof(proof.id, { isPublic: body.isPublic === true })
  return json({ isPublic: body.isPublic === true, replayPath: `/dare/${dare.id}/replay` })
}
