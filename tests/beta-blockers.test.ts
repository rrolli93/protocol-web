import { describe, expect, it, vi } from 'vitest'
import { createProofChecker } from '@/lib/dare/ai'
import { deadlineAtFromHours, DEADLINE_CLIENT_BUFFER_MS } from '@/lib/dare/deadline'
import { GeminiProofChecker } from '@/lib/dare/gemini'
import { applySignupMeta, blankProfile, readSignupMeta, signupAuthMetadata } from '@/lib/dare/signup-profile'
import { formatChfAmount, proofReviewLabel } from '@/lib/dare/ui'
import { validateDeadline } from '@/lib/dare/validation'
import { NOW } from './helpers'

describe('beta blockers', () => {
  it('keeps email sign-up details in auth metadata and applies them later', () => {
    const meta = signupAuthMetadata({ username: 'Fresh Friend', dob: '1994-04-12' })
    expect(readSignupMeta(meta)).toMatchObject({ handle: 'freshfriend', dob: '1994-04-12', ageConfirmed: true })
    const created = blankProfile({ id: 'user-1', email: 'fresh.friend@example.com', meta })
    expect(created.handle).toBe('freshfriend')
    expect(created.dob).toBe('1994-04-12')
    expect(created.ageConfirmed).toBe(true)
    const recovered = applySignupMeta({
      ...created,
      handle: 'freshfriend',
      dob: null,
      ageConfirmed: false,
    }, meta)
    expect(recovered.ageConfirmed).toBe(true)
    expect(recovered.dob).toBe('1994-04-12')
  })

  it('treats a 24 hour deadline as valid even with a short request delay', () => {
    const chosen = deadlineAtFromHours(24, NOW.getTime())
    expect(new Date(chosen).getTime() - NOW.getTime()).toBe(24 * 60 * 60 * 1000 + DEADLINE_CLIENT_BUFFER_MS)
    const arrived = new Date(NOW.getTime() + 1500)
    expect(validateDeadline(new Date(NOW.getTime() + 24 * 60 * 60 * 1000).toISOString(), arrived)).toBeNull()
  })

  it('uses a current Gemini Flash model and queues on rate limits', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response('nope', { status: 429 }))
      .mockResolvedValueOnce(new Response('nope', { status: 429 }))
    const checker = new GeminiProofChecker('test-key', fetchImpl as unknown as typeof fetch)
    expect(checker.id).toBe('gemini-3.6-flash')
    const result = await checker.check({
      rules: 'Read 20 pages',
      codeWord: 'amber-river',
      durationS: 12,
      bountyCents: 0,
      videoBase64: 'AAAA',
      mimeType: 'video/webm',
    })
    expect(result).toMatchObject({ verdict: 'unsure', concerns: ['model rate limited'] })
    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain('gemini-3.6-flash')
  })

  it('does not pick Gemini unless a key is present, and labels free dares clearly', () => {
    expect(createProofChecker({ DARE_AI_PROVIDER: 'gemini' }).id).toBe('mock-proof-v1')
    expect(formatChfAmount(0)).toBe('Free')
    expect(proofReviewLabel('pending')).toMatch(/review/)
  })
})
