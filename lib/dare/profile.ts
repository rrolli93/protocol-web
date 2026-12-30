import { isAtLeast18 } from './validation'
import type { User } from './types'

export interface PendingProfile {
  handle?: string
  displayName?: string
  dob?: string
  ageConfirmed?: boolean
}

function cleanHandle(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const handle = value.trim().toLowerCase().replace(/\s/g, '')
  return handle.length >= 3 ? handle : undefined
}

/** Read signup fields stored on the auth user before a session existed. */
export function pendingProfileFromMetadata(meta: unknown): PendingProfile | null {
  if (!meta || typeof meta !== 'object') return null
  const row = meta as Record<string, unknown>
  const handle = cleanHandle(row.handle) ?? cleanHandle(row.username)
  const dob = typeof row.dob === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.dob) ? row.dob : undefined
  const ageConfirmed = row.age_confirmed === true || row.ageConfirmed === true
  const displayName = typeof row.display_name === 'string' && row.display_name.trim()
    ? row.display_name.trim()
    : typeof row.displayName === 'string' && row.displayName.trim()
      ? row.displayName.trim()
      : handle
  if (!handle && !dob && !ageConfirmed) return null
  return { handle, displayName, dob, ageConfirmed }
}

export function mergePendingProfile(user: User, pending: PendingProfile | null, now = new Date()): User {
  if (!pending) return user
  const handle = pending.handle && pending.handle.length >= 3 ? pending.handle : user.handle
  const dob = pending.dob ?? user.dob
  const wantsAge = pending.ageConfirmed === true || user.ageConfirmed
  return {
    ...user,
    handle,
    displayName: pending.displayName?.trim() || user.displayName || handle,
    dob: dob ?? null,
    ageConfirmed: wantsAge && isAtLeast18(dob, now),
  }
}

export function profileChanged(before: User, after: User): boolean {
  return before.handle !== after.handle
    || before.displayName !== after.displayName
    || before.dob !== after.dob
    || before.ageConfirmed !== after.ageConfirmed
}

export function profileIncomplete(user: { ageConfirmed?: boolean; dob?: string | null }, now = new Date()): boolean {
  return user.ageConfirmed !== true || !isAtLeast18(user.dob, now)
}
