const HOUR_MS = 60 * 60 * 1000

/** Extra time so a 24h choice is still valid after the request reaches the server. */
export const DEADLINE_CLIENT_BUFFER_MS = 2 * 60 * 1000

/** Clock and network slack. A deadline this close to 24h still counts as the 24h option. */
export const DEADLINE_GRACE_MS = 5 * 60 * 1000

export const MIN_DEADLINE_HOURS = 24
export const MAX_DEADLINE_DAYS = 30

export function deadlineAtFromHours(hours: number, now = Date.now()): string {
  const safeHours = Number.isFinite(hours) ? hours : MIN_DEADLINE_HOURS
  return new Date(now + safeHours * HOUR_MS + DEADLINE_CLIENT_BUFFER_MS).toISOString()
}

export function deadlineAtFromHoursOnServer(hours: number, now = new Date()): string {
  return deadlineAtFromHours(hours, now.getTime())
}
