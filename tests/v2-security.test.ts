import { describe, expect, it } from 'vitest'
import { canReadProof, capturedFunderIds, fundingUnlocksProof } from '@/lib/dare/access'
import { resolveAdmin } from '@/lib/dare/roles'
import { presentDare } from '@/lib/dare/present'
import { newOAuthState, oauthStatesMatch } from '@/lib/dare/oauth-state'
import { startCheckout } from '@/lib/dare/checkout'
import { adult, createFundedDare, fresh, NOW, payBounty, seedPair } from './helpers'
import { createDareForUser } from '@/lib/dare/create-dare'
import { CHARITY_ID, daysFromNow } from './helpers'

describe('v2 security', () => {
  it('does not treat a profile email as admin when the auth email differs', () => {
    expect(resolveAdmin({
      userId: 'user-1',
      authEmail: 'real@example.com',
      storedAdmin: false,
      env: { DARE_ADMIN_EMAILS: 'admin@example.com' },
    })).toBe(false)
    expect(resolveAdmin({
      userId: 'user-1',
      authEmail: 'admin@example.com',
      storedAdmin: false,
      env: { DARE_ADMIN_EMAILS: 'admin@example.com' },
    })).toBe(true)
    expect(resolveAdmin({
      userId: 'admin-uuid',
      authEmail: 'anyone@example.com',
      storedAdmin: false,
      env: { DARE_ADMIN_IDS: 'admin-uuid' },
    })).toBe(true)
  })

  it('does not unlock proof for a pending checkout', async () => {
    expect(fundingUnlocksProof('pending')).toBe(false)
    expect(fundingUnlocksProof('captured')).toBe(true)
    const { repo, stripe } = fresh()
    const { funder, doer } = await seedPair(repo)
    const dare = await createFundedDare(repo, funder)
    await repo.setDoer(dare.id, doer.id)
    const checkout = await startCheckout({
      dareId: dare.id,
      amountCents: 2_000,
      user: funder,
      successUrl: 'http://localhost/ok',
      cancelUrl: 'http://localhost/no',
      paidMode: true,
      now: NOW,
    }, repo, stripe)
    if (!checkout.ok) throw new Error(checkout.error)
    const pendingView = await presentDare(dare, repo, funder)
    expect(pendingView.viewer.isFunder).toBe(false)
    expect(pendingView.viewer.pendingCheckout).toBe(true)
    expect(pendingView.proofs).toEqual([])
    expect(canReadProof(funder.id, {
      doerId: doer.id,
      creatorId: funder.id,
      dareDoerId: doer.id,
      funderIds: capturedFunderIds(await repo.listFundings(dare.id)),
      isAdmin: false,
    })).toBe(true) // creator can still read
    const stranger = adult({ handle: 'sam' })
    await repo.upsertUser(stranger)
    const strangerCheckout = await startCheckout({
      dareId: dare.id,
      amountCents: 2_000,
      user: stranger,
      successUrl: 'http://localhost/ok',
      cancelUrl: 'http://localhost/no',
      paidMode: true,
      now: NOW,
    }, repo, stripe)
    if (!strangerCheckout.ok) throw new Error(strangerCheckout.error)
    expect(canReadProof(stranger.id, {
      doerId: doer.id,
      creatorId: funder.id,
      dareDoerId: doer.id,
      funderIds: capturedFunderIds(await repo.listFundings(dare.id)),
      isAdmin: false,
    })).toBe(false)
    await payBounty(repo, stripe, dare.id, stranger, 2_000)
    expect(canReadProof(stranger.id, {
      doerId: doer.id,
      creatorId: funder.id,
      dareDoerId: doer.id,
      funderIds: capturedFunderIds(await repo.listFundings(dare.id)),
      isAdmin: false,
    })).toBe(true)
  })

  it('lets a solo doer pledge their own dare', async () => {
    const { repo, stripe } = fresh()
    const person = adult({ handle: 'solo' })
    await repo.upsertUser(person)
    const created = await createDareForUser({
      title: 'Read 20 pages',
      rules: 'Read 20 pages of a paper book out loud.',
      category: 'habits',
      mode: 'solo',
      deadlineAt: daysFromNow(3),
      charityId: CHARITY_ID,
    }, person, repo, NOW)
    if (!created.ok) throw new Error(created.error)
    const pledge = await startCheckout({
      dareId: created.data.id,
      amountCents: 2_000,
      user: person,
      successUrl: 'http://localhost/ok',
      cancelUrl: 'http://localhost/no',
      paidMode: true,
      now: NOW,
    }, repo, stripe)
    expect(pledge.ok).toBe(true)
  })

  it('issues a non-predictable OAuth state', () => {
    const first = newOAuthState()
    const second = newOAuthState()
    expect(first).toHaveLength(48)
    expect(first).not.toBe(second)
    expect(oauthStatesMatch(first, first)).toBe(true)
    expect(oauthStatesMatch(first, second)).toBe(false)
    expect(oauthStatesMatch(first, 'user-id')).toBe(false)
  })
})
