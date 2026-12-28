export function stravaClientId(): string {
  return process.env.STRAVA_CLIENT_ID ?? process.env.NEXT_PUBLIC_STRAVA_CLIENT_ID ?? ''
}

export function stravaCallbackUrl(): string {
  const origin = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  return `${origin}/api/strava/callback`
}

export function buildStravaAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: stravaClientId(),
    redirect_uri: stravaCallbackUrl(),
    response_type: 'code',
    approval_prompt: 'auto',
    scope: 'activity:read_all',
    state,
  })
  return `https://www.strava.com/oauth/authorize?${params.toString()}`
}

export interface StravaActivity {
  id: number
  name: string
  type: string
  distance: number
  moving_time: number
  start_date: string
}

export async function getRecentActivities(accessToken: string, perPage = 30): Promise<StravaActivity[]> {
  const res = await fetch(
    `https://www.strava.com/api/v3/athlete/activities?per_page=${perPage}&page=1`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!res.ok) throw new Error(`Strava fetch failed: ${res.status}`)
  return res.json()
}

export function metresToKm(m: number): number {
  return Math.round((m / 1000) * 100) / 100
}
