import { handleFromEmail } from './auth-google'
import { isAtLeast18 } from './validation'
import type { User } from './types'

export interface SignupMeta {
  handle?: string
  dob?: string
  ageConfirmed?: boolean
}

function asRecord(meta: unknown): Record<string, unknown> {
  return meta && typeof meta === 'object' ? meta as Record<string, unknown> : {}
}

function cleanHandle(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const handle = value.trim().toLowerCase().replace(/\s/g, '')
  return handle.length >= 3 ? handle.slice(0, 20) : undefined
}

/** Username, date of birth, and 18+ flag stored on the auth user at email sign-up. */
export function readSignupMeta(meta: unknown): SignupMeta {
  const row = asRecord(meta)
  const dob = typeof row.dob === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.dob) ? row.dob : undefined
  return {
    handle: cleanHandle(row.username) ?? cleanHandle(row.handle),
    dob,
    ageConfirmed: row.age_confirmed === true || row.ageConfirmed === true,
  }
}

export function signupAuthMetadata(args: { username: string; dob: string }): Record<string, unknown> {
  const handle = cleanHandle(args.username) ?? args.username.trim().toLowerCase()
  return {
    username: handle,
    handle,
    dob: args.dob,
    age_confirmed: true,
  }
}

export function blankProfile(args: { id: string; email: string; meta?: unknown }): User {
  const meta = readSignupMeta(args.meta)
  const derived = handleFromEmail(args.email || args.id)
  const handle = meta.handle ?? derived
  const dob = meta.dob ?? null
  return {
    id: args.id,
    handle,
    displayName: handle,
    email: args.email,
    avatarUrl: null,
    country: null,
    createdAt: new Date().toISOString(),
    stripeAccountId: null,
    payoutsEnabled: false,
    dob,
    ageConfirmed: meta.ageConfirmed === true && isAtLeast18(dob),
    isAdmin: false,
  }
}

/** Fill missing sign-up fields from auth metadata without overwriting a completed profile. */
export function applySignupMeta(user: User, meta: unknown, email?: string): User {
  const pending = readSignupMeta(meta)
  const handle = user.handle && user.handle.length >= 3 ? user.handle : (pending.handle ?? user.handle)
  const dob = user.dob || pending.dob || null
  const ageConfirmed = user.ageConfirmed || (pending.ageConfirmed === true && isAtLeast18(dob))
  return {
    ...user,
    handle,
    displayName: user.displayName || handle,
    email: email || user.email,
    dob,
    ageConfirmed: Boolean(ageConfirmed && isAtLeast18(dob)),
  }
}

export function needsAgeConfirmation(user: { ageConfirmed?: boolean; dob?: string | null } | null | undefined): boolean {
  return !user?.ageConfirmed || !isAtLeast18(user.dob)
}
