import { capturedFunderIds, fundingUnlocksProof } from './access'
import type { DareRepo } from './repo'
import type { Dare, User } from './types'

/** Visual progress for a dare card. Not a payment state. */
export function dareProgress(status: string): number {
  switch (status) {
    case 'draft': return 8
    case 'open': return 22
    case 'accepted': return 42
    case 'proof_submitted': return 64
    case 'in_review': return 76
    case 'completed': return 90
    case 'paid_out':
    case 'failed':
    case 'refunded':
    case 'cancelled':
      return 100
    default: return 0
  }
}

export async function presentDare(dare: Dare, repo: DareRepo, viewer: User | null) {
  const fundings = await repo.listFundings(dare.id)
  const bountyCents = fundings
    .filter((row) => row.status === 'captured' || row.status === 'transferred' || row.status === 'donated')
    .reduce((sum, row) => sum + row.amountCents, 0)
  const isDoer = viewer?.id === dare.doerId
  const isCreator = viewer?.id === dare.creatorId
  const isFunder = viewer ? fundings.some((row) => row.funderId === viewer.id && fundingUnlocksProof(row.status)) : false
  const pendingCheckout = viewer ? fundings.some((row) => row.funderId === viewer.id && row.status === 'pending') : false
  const isAdmin = viewer?.isAdmin === true
  const involved = isDoer || isCreator || isFunder || isAdmin
  const allProofs = await repo.listProofs(dare.id)
  const proofs = involved ? allProofs : []
  const charity = dare.charityId ? await repo.getCharity(dare.charityId) : null
  const publicProof = allProofs.find((proof) => proof.isPublic) ?? null
  const creator = await repo.getUser(dare.creatorId)
  const doer = dare.doerId ? await repo.getUser(dare.doerId) : null
  return {
    id: dare.id,
    title: dare.title,
    rules: dare.rules,
    category: dare.category,
    mode: dare.mode,
    status: dare.status,
    deadlineAt: dare.deadlineAt,
    currency: dare.currency,
    bountyCents,
    charity,
    failOutcome: dare.failOutcome,
    framing: dare.proofRequirements.framing,
    creatorId: dare.creatorId,
    creatorHandle: creator?.handle ?? null,
    creatorName: creator?.displayName ?? creator?.handle ?? null,
    doerId: dare.doerId,
    doerHandle: doer?.handle ?? null,
    disputeWindowEndsAt: dare.disputeWindowEndsAt,
    codeWord: isDoer ? dare.codeWord : null,
    gesture: isDoer ? dare.gesture : null,
    sharePath: `/dare/${dare.id}/invite`,
    replayPath: publicProof && (dare.status === 'completed' || dare.status === 'paid_out') ? `/dare/${dare.id}/replay` : null,
    viewer: { isDoer, isCreator, isFunder, isAdmin, pendingCheckout },
    proofs: proofs.map((proof) => ({
      id: proof.id,
      reviewStatus: proof.reviewStatus,
      aiVerdict: proof.aiVerdict,
      aiConfidence: proof.aiConfidence,
      aiRationale: proof.aiRationale,
      aiModel: proof.aiModel,
      submittedAt: proof.submittedAt,
      durationS: proof.durationS,
      mimeType: proof.mimeType,
      isPublic: proof.isPublic,
    })),
    publicProofId: publicProof && (dare.status === 'completed' || dare.status === 'paid_out') ? publicProof.id : null,
    fundings: involved
      ? fundings.map((row) => ({
          id: row.id,
          funderId: row.funderId,
          amountCents: row.amountCents,
          status: row.status,
          captureMethod: row.captureMethod,
        }))
      : [],
    capturedFunderCount: new Set(capturedFunderIds(fundings)).size,
  }
}
