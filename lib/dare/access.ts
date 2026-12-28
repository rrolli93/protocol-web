import type { FundingStatus } from './types'

const PROOF_FUNDING_STATUSES: FundingStatus[] = ['captured', 'transferred', 'donated']

export function fundingUnlocksProof(status: string): boolean {
  return PROOF_FUNDING_STATUSES.includes(status as FundingStatus)
}

export function capturedFunderIds(fundings: Array<{ funderId: string; status: string }>): string[] {
  return fundings.filter((row) => fundingUnlocksProof(row.status)).map((row) => row.funderId)
}

/** Mirrors the proofs SELECT policy: stranger and unpaid checkout reads are denied. */
export function canReadProof(actorId: string | null, args: {
  doerId: string
  creatorId: string
  dareDoerId: string | null
  funderIds: string[]
  isAdmin: boolean
  isPublic?: boolean
  dareStatus?: string
}): boolean {
  if (args.isPublic && (args.dareStatus === 'completed' || args.dareStatus === 'paid_out')) return true
  if (!actorId) return false
  if (args.isAdmin) return true
  if (actorId === args.doerId) return true
  if (actorId === args.creatorId) return true
  if (actorId === args.dareDoerId) return true
  return args.funderIds.includes(actorId)
}

export function canWriteFunding(actorRole: 'anon' | 'authenticated' | 'service_role'): boolean {
  return actorRole === 'service_role'
}
