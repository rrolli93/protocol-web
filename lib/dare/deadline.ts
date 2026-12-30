import { DEADLINE_CLIENT_BUFFER_MS } from './validation'

/** Build a deadline the 24h option can actually submit after the request leaves the browser. */
export function deadlineFromHours(hours: number, now = Date.now()): string {
  return new Date(now + hours * 60 * 60 * 1000 + DEADLINE_CLIENT_BUFFER_MS).toISOString()
}
