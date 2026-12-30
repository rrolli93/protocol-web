const HOUR_MS = 60 * 60 * 1000

/** Server accepts a 24h dare even if the request arrives a few minutes later. */
export const DEADLINE_GRACE_MS = 5 * 60 * 1000

/** Client sends a little more than the chosen window so the 24h option stays valid in flight. */
export const DEADLINE_CLIENT_BUFFER_MS = 2 * 60 * 1000

export function deadlineAtForHours(hours: number, now = Date.now()): string {
  return new Date(now + hours * HOUR_MS + DEADLINE_CLIENT_BUFFER_MS).toISOString()
}
