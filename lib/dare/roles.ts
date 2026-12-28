import { isAdminEmail, isAdminId, type DareEnv } from './flags'
import type { User } from './types'

/**
 * Admin is keyed by the authenticated user id and the auth email.
 * Profile email is user-editable and must never grant review or settlement rights.
 */
export function resolveAdmin(args: {
  userId: string
  authEmail: string | null | undefined
  storedAdmin: boolean
  env?: DareEnv
}): boolean {
  if (args.storedAdmin) return true
  if (isAdminId(args.userId, args.env)) return true
  return isAdminEmail(args.authEmail, args.env)
}

export function applyAdminFlag(user: User, authEmail: string | null | undefined, env: DareEnv = process.env): User {
  const isAdmin = resolveAdmin({
    userId: user.id,
    authEmail,
    storedAdmin: user.isAdmin,
    env,
  })
  return isAdmin === user.isAdmin ? user : { ...user, isAdmin }
}
