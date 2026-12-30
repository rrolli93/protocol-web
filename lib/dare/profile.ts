import { handleFromEmail } from './auth-google'
import { isAtLeast18 } from './validation'
import type { User } from './types'

export interface SignupProfileInput {
  username: string
  dob: string
}

export interface AuthProfileSource {
  id: string
  email?: string | null
  user_metadata?: Record<string, unknown> | null
}

function cleanHandle(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const handle = value.trim().toLowerCase().replace(/\s/g, '')
  return handle.length >= 3 ? handle.slice(0, 30) : null
}

function cleanDob(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

/** Stored on the auth user at email sign-up so confirmation can restore the profile. */
export function signupUserMetadata(input: SignupProfileInput): Record<string, string | boolean> {
  const handle = cleanHandle(input.username) ?? input.username.trim().toLowerCase()
  return {
    username: handle,
    handle,
    display_name: handle,
    dob: input.dob,
    age_confirmed: true,
  }
}

export function profileFromSignupMetadata(
  metadata: Record<string, unknown> | null | undefined,
  now = new Date(),
): { handle: string | null; dob: string | null; ageConfirmed: boolean } | null {
  if (!metadata) return null
  const handle = cleanHandle(metadata.handle ?? metadata.username ?? metadata.display_name)
  const dob = cleanDob(metadata.dob)
  const ageConfirmed = metadata.age_confirmed === true && isAtLeast18(dob, now)
  if (!handle && !dob && !ageConfirmed) return null
  return { handle, dob, ageConfirmed }
}

export function blankUser(source: AuthProfileSource, now = new Date()): User {
  const email = source.email ?? ''
  const handle = handleFromEmail(email || source.id)
  return {
    id: source.id,
    handle,
    displayName: handle,
    email,
    avatarUrl: null,
    country: null,
    createdAt: now.toISOString(),
    stripeAccountId: null,
    payoutsEnabled: false,
    dob: null,
    ageConfirmed: false,
    isAdmin: false,
  }
}

/**
 * Fill a missing or incomplete profile from sign-up metadata.
 * A confirmed 18+ profile is left alone.
 */
export function applySignupProfile(user: User, source: AuthProfileSource, now = new Date()): User {
  const pending = profileFromSignupMetadata(source.user_metadata ?? null, now)
  const email = source.email || user.email
  if (!pending) return { ...user, email }
  if (user.ageConfirmed && user.dob) {
    return {
      ...user,
      email,
      handle: user.handle || pending.handle || user.handle,
      displayName: user.displayName || pending.handle || user.displayName,
    }
  }
  const handle = pending.handle ?? user.handle
  return {
    ...user,
    email,
    handle,
    displayName: pending.handle ?? user.displayName ?? handle,
    dob: pending.dob ?? user.dob,
    ageConfirmed: pending.ageConfirmed || (user.ageConfirmed && isAtLeast18(user.dob, now)),
  }
}

export function profileNeedsSave(before: User | null, after: User): boolean {
  if (!before) return true
  return before.handle !== after.handle
    || before.displayName !== after.displayName
    || before.dob !== after.dob
    || before.ageConfirmed !== after.ageConfirmed
    || before.email !== after.email
}
