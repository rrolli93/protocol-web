import { randomBytes, timingSafeEqual } from 'crypto'

export const OAUTH_STATE_COOKIE = 'dare_oauth_state'
export const OAUTH_STATE_MAX_AGE = 10 * 60

export function newOAuthState(): string {
  return randomBytes(24).toString('hex')
}

export function oauthStatesMatch(expected: string | undefined, received: string | null | undefined): boolean {
  if (!expected || !received) return false
  const left = Buffer.from(expected)
  const right = Buffer.from(received)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function oauthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: OAUTH_STATE_MAX_AGE,
    secure: process.env.NODE_ENV === 'production',
  }
}
