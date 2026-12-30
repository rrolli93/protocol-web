import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { emailCallbackUrl } from '@/lib/dare/auth-google'
import { deadlineFromHours } from '@/lib/dare/deadline'
import { GeminiProofChecker, parseGeminiText } from '@/lib/dare/gemini'
import { mergePendingProfile, pendingProfileFromMetadata, profileIncomplete } from '@/lib/dare/profile'
import { formatChfAmount, proofStatusLabel } from '@/lib/dare/ui'
import { validateDeadline } from '@/lib/dare/validation'
import { adult } from './helpers'

describe('beta blockers', () => {
  it('keeps signup details in auth metadata and confirmation callback URLs', () => {
    const pending = pendingProfileFromMetadata({
      handle: 'InvitedFriend',
      display_name: 'InvitedFriend',
      dob: '1994-04-12',
      age_confirmed: true,
    })
    expect(pending).toMatchObject({ handle: 'invitedfriend', dob: '1994-04-12', ageConfirmed: true })
    const saved = mergePendingProfile(adult({ handle: 'friend', displayName: 'friend', dob: null, ageConfirmed: false }), pending)
    expect(saved.handle).toBe('invitedfriend')
    expect(saved.ageConfirmed).toBe(true)
    expect(profileIncomplete({ ageConfirmed: false, dob: null })).toBe(true)
    expect(emailCallbackUrl('https://protocol-web-theta.vercel.app', '/dare/abc/invite')).toBe(
      'https://protocol-web-theta.vercel.app/auth/callback?next=%2Fdare%2Fabc%2Finvite',
    )
    const signup = readFileSync('app/signup/page.tsx', 'utf8')
    expect(signup).toContain('Check your email.')
    expect(signup).toContain('emailRedirectTo')
    expect(signup).toContain('savePendingProfile')
    expect(signup).not.toContain('from(\'users\').insert')
    const landing = readFileSync('app/page.tsx', 'utf8')
    expect(landing).toContain('/auth/callback?code=')
  })

  it('sends people missing an 18+ confirmation through the profile step', () => {
    const welcome = readFileSync('app/welcome/page.tsx', 'utf8')
    const guard = readFileSync('app/components/AuthGuard.tsx', 'utf8')
    const create = readFileSync('app/create/page.tsx', 'utf8')
    const profile = readFileSync('app/profile/page.tsx', 'utf8')
    expect(welcome).toContain('You are signed in.')
    expect(welcome).not.toContain('Google signed you in')
    expect(guard).toContain('profileIncomplete')
    expect(guard).toContain('welcomePath')
    expect(create).toContain('welcomePath')
    expect(profile).toContain('Confirm you are 18+')
  })

  it('lets the 24h option survive the trip from the browser to the server', () => {
    const now = Date.parse('2026-12-30T10:00:00.000Z')
    const deadline = deadlineFromHours(24, now)
    expect(validateDeadline(deadline, new Date(now))).toBeNull()
    expect(validateDeadline(deadline, new Date(now + 90_000))).toBeNull()
    expect(validateDeadline(new Date(now + 24 * 60 * 60 * 1000).toISOString(), new Date(now + 1_000))).toBeNull()
  })

  it('shows a loading invite and a free bounty label', () => {
    const invite = readFileSync('app/dare/[id]/invite/page.tsx', 'utf8')
    expect(invite).toContain('Loading the invite')
    expect(invite).toContain("'Free'")
    expect(formatChfAmount(0)).toBe('Free')
    expect(proofStatusLabel('pending')).toMatch(/review/)
    expect(proofStatusLabel('pending')).not.toMatch(/verified proof/)
  })

  it('uses Gemini 3.8 Flash, retries a rate limit, and queues a hard failure', async () => {
    const calls: string[] = []
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input)
      calls.push(url)
      if (calls.length === 1) {
        return new Response('slow down', { status: 429, headers: { 'retry-after': '0' } })
      }
      return Response.json({
        candidates: [{ content: { parts: [{ text: '{"verdict":"unsure","confidence":0.2,"rep_count":null,"cut_detected":false,"concerns":[],"rationale":"queued","code_word_heard":false}' }] } }],
      })
    }
    const checker = new GeminiProofChecker('test-key', fetchImpl)
    expect(checker.id).toBe('gemini-3.8-flash')
    const result = await checker.check({
      rules: '100 push-ups',
      codeWord: 'amber-river',
      durationS: 20,
      bountyCents: 0,
      videoBase64: 'AAAA',
      mimeType: 'video/webm',
    })
    expect(parseGeminiText(JSON.stringify(result))).toMatchObject({ verdict: 'unsure' })
    expect(calls).toHaveLength(2)
    expect(calls[0]).toContain('gemini-3.8-flash')
    expect(calls[0]).not.toContain('key=')

    const failing = new GeminiProofChecker('test-key', async () => new Response('nope', { status: 500 }))
    await expect(failing.check({
      rules: '100 push-ups',
      codeWord: 'amber-river',
      durationS: 20,
      bountyCents: 0,
      videoBase64: 'AAAA',
    })).resolves.toMatchObject({ verdict: 'unsure', concerns: ['provider HTTP 500'] })
  })
})
