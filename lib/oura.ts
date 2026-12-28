const OURA_CLIENT_ID = process.env.NEXT_PUBLIC_OURA_CLIENT_ID ?? process.env.OURA_CLIENT_ID ?? ''

export function ouraCallbackUrl(): string {
  const origin = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  return `${origin}/api/oura/callback`
}

export function buildOuraAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: OURA_CLIENT_ID,
    redirect_uri: ouraCallbackUrl(),
    response_type: 'code',
    scope: 'daily heartrate workout session spo2 tag',
    state,
  })
  return `https://cloud.ouraring.com/oauth/authorize?${params.toString()}`
}

export interface OuraSleepData {
  id: string
  day: string
  score?: number
  total_sleep_duration?: number
  deep_sleep_duration?: number
  rem_sleep_duration?: number
  light_sleep_duration?: number
  latency?: number
  efficiency?: number
  average_hrv?: number
  average_heart_rate?: number
  lowest_heart_rate?: number
  restless_periods?: number
}

export interface OuraActivityData {
  id: string
  day: string
  score?: number
  steps?: number
  active_calories?: number
  total_calories?: number
  met?: { average?: number }
  sessions?: Array<{ sport: string; calories?: number; duration_seconds?: number }>
}

export interface OuraReadinessData {
  id: string
  day: string
  score?: number
  temperature_deviation?: number
  hrv_balance_score?: number
  recovery_index_score?: number
  resting_heart_rate_score?: number
  activity_balance_score?: number
  sleep_balance_score?: number
}
