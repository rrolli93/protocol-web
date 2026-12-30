import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { afterAuthLogin, emailCallbackUrl } from '@/lib/dare/auth-google'
import { deadlineAtForHours } from '@/lib/dare/deadline'
import { applySignupProfile, blankUser, profileFromSignupMetadata, signupUserMetadata } from '@/lib/dare/profile'
import { formatChfAmount, proofReviewLabel, proofReviewNotice } from '@/lib/dare/ui'
import { validateDeadline } from '@/lib/dare/validation'

const INVITE = '/dare/33333333-3333-4333-8333-333333333333/invite'
const NOW = new Date('2026-12-30T12:00:00.000Z')

describe('email sign-up profile', () => {
  it('stores username, date of birth, and 18+ confirmation in auth metadata', () => {
    expect(signupUserMetadata({ username: 'Fresh Friend', dob: '1994-04-12' })).toMatchObject({
      handle: 'freshfriend',
      dob: '1994-04-12',
      age_confirmed: true,
    })
  })

  it('restores the sign-up profile after confirmation instead of an email-only handle', () => {
    const source = {
      id: 'user-1',
      email: 'fresh.friend@example.com',
      user_metadata: signupUserMetadata({ username: 'dashrunner', dob: '1994-04-12' }),
    }
    const restored = applySignupProfile(blankUser(source, NOW), source, NOW)
    expect(restored.handle).toBe('dashrunner')
    expect(restored.dob).toBe('1994-04-12')
    expect(restored.ageConfirmed).toBe(true)
  })

  it('does not confirm age from metadata when the date of birth is under 18', () => {
    const pending = profileFromSignupMetadata({
      username: 'kiddo',
      dob: '2015-01-01',
      age_confirmed: true,
    }, NOW)
    expect(pending?.ageConfirmed).toBe(false)
  })

  it('sends the confirmation link through the auth callback and back to the invite', () => {
    expect(emailCallbackUrl('https://protocol-web-theta.vercel.app', INVITE)).toBe(
      `https://protocol-web-theta.vercel.app/auth/callback?next=${encodeURIComponent(INVITE)}`,
    )
    expect(afterAuthLogin({ ageConfirmed: true, next: INVITE })).toBe(INVITE)
    expect(afterAuthLogin({ ageConfirmed: false, next: '/create' })).toBe('/welcome?next=%2Fcreate')
  })

  it('keeps check-your-email copy and does not write the users table before a session', () => {
    const signup = readFileSync('app/signup/page.tsx', 'utf8')
    const welcome = readFileSync('app/welcome/page.tsx', 'utf8')
    const profile = readFileSync('app/profile/page.tsx', 'utf8')
    expect(signup).toContain('Check your email')
    expect(signup).toContain('emailRedirectTo')
    expect(signup).toContain('signupUserMetadata')
    expect(signup).not.toContain("from('users')")
    expect(welcome).toContain('You are signed in.')
    expect(welcome).not.toContain('Google signed you in')
    expect(profile).toContain('Save age confirmation')
  })
})

describe('deadline and copy', () => {
  it('lets a 24h client deadline survive a short request delay', () => {
    const sent = deadlineAtForHours(24, NOW.getTime())
    expect(validateDeadline(sent, new Date(NOW.getTime() + 15_000))).toBeNull()
  })

  it('labels a free dare Free and does not call pending proof verified', () => {
    expect(formatChfAmount(0)).toBe('Free')
    expect(proofReviewLabel('pending')).toBe('Waiting for review')
    expect(proofReviewNotice(0)).not.toMatch(/paid video/i)
    expect(proofReviewNotice(2500)).toMatch(/paid video/i)
  })
})
