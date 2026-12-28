import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { oauthStatesMatch, OAUTH_STATE_COOKIE } from '@/lib/dare/oauth-state'
import { stravaCallbackUrl } from '@/lib/strava'

export const maxDuration = 10

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const state = searchParams.get('state')
  const jar = await cookies()
  const expected = jar.get(OAUTH_STATE_COOKIE)?.value

  const fail = (reason: string) => {
    const response = NextResponse.redirect(new URL(`/profile?strava=error&reason=${reason}`, request.url))
    response.cookies.set(OAUTH_STATE_COOKIE, '', { path: '/', maxAge: 0 })
    return response
  }

  if (error || !code || !state) return fail('missing_params')
  if (!oauthStatesMatch(expected, state)) return fail('state')

  const { currentUser } = await import('@/lib/dare/http')
  const sessionUser = await currentUser()
  if (!sessionUser) return fail('auth')

  const clientId = process.env.STRAVA_CLIENT_ID
  const clientSecret = process.env.STRAVA_CLIENT_SECRET
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!clientId || !clientSecret || !supabaseUrl || !serviceKey) return fail('not_configured')

  let tokens: { access_token: string; refresh_token: string; expires_at: number; token_type?: string; athlete?: { id?: number } }
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    const tokenRes = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: stravaCallbackUrl(),
      }),
      signal: controller.signal,
    })
    clearTimeout(timeout)
    if (!tokenRes.ok) return fail(`token_${tokenRes.status}`)
    tokens = await tokenRes.json()
  } catch {
    return fail('fetch_failed')
  }

  const supabase = createClient(supabaseUrl, serviceKey)
  const saved = await supabase.from('user_integrations').upsert({
    user_id: sessionUser.id,
    provider: 'strava',
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: new Date(tokens.expires_at * 1000).toISOString(),
    scope: 'activity:read_all',
    provider_user_id: tokens.athlete?.id?.toString(),
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,provider' })
  if (saved.error) return fail('persist')

  await supabase.from('users')
    .update({ strava_connected: true, updated_at: new Date().toISOString() })
    .eq('id', sessionUser.id)

  const response = NextResponse.redirect(new URL('/profile?strava=connected', request.url))
  response.cookies.set(OAUTH_STATE_COOKIE, '', { path: '/', maxAge: 0 })
  return response
}
