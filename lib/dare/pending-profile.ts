const KEY = 'dare_pending_profile'

export interface StoredPendingProfile {
  handle: string
  displayName: string
  dob: string
  ageConfirmed: true
}

export function savePendingProfile(profile: StoredPendingProfile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile))
  } catch {
    // Private mode can block storage. Metadata on the auth user is the fallback.
  }
}

export function readPendingProfile(): StoredPendingProfile | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<StoredPendingProfile>
    if (!value.handle || !value.dob || value.ageConfirmed !== true) return null
    return {
      handle: value.handle,
      displayName: value.displayName || value.handle,
      dob: value.dob,
      ageConfirmed: true,
    }
  } catch {
    return null
  }
}

export function clearPendingProfile(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Ignore storage failures.
  }
}

/** Apply signup details once a session exists. Safe to call on every signed-in page. */
export async function flushPendingProfile(): Promise<boolean> {
  const pending = readPendingProfile()
  if (!pending) return false
  const response = await fetch('/api/me', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      handle: pending.handle,
      displayName: pending.displayName,
      dob: pending.dob,
      ageConfirmed: true,
    }),
  })
  if (response.ok) {
    clearPendingProfile()
    return true
  }
  return false
}
