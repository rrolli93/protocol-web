import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { oauthStatesMatch, OAUTH_STATE_COOKIE } from '@/lib/dare/oauth-state'
import { ouraCallbackUrl } from '@/lib/oura'

export const maxDuration = 15

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const jar = await cookies()
  const cookie = jar.get(OAUTH_STATE_COOKIE)?.value ?? ''
  const [expectedState, expectedUser] = cookie.split(':')

  const fail = (reason: string) => {
    const response = NextResponse.redirect(new URL(`/profile?oura=error&reason=${reason}`, request.url))
    response.cookies.set(OAUTH_STATE_COOKIE, '', { path: '/', maxAge: 0 })
    return response
  }

  if (error || !code || !state) return fail('missing_params')
  if (!oauthStatesMatch(expectedState, state)) return fail('state')

  const { currentUser } = await import('@/lib/dare/http')
  const sessionUser = await currentUser()
  if (!sessionUser || sessionUser.id !== expectedUser) return fail('auth')

  const clientId = process.env.OURA_CLIENT_ID
  const clientSecret = process.env.OURA_CLIENT_SECRET
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!clientId || !clientSecret || !supabaseUrl || !serviceKey) return fail('not_configured')

  const tokenRes = await fetch('https://api.ouraring.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: ouraCallbackUrl(),
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })
  if (!tokenRes.ok) return fail('token_exchange')
  const tokens = await tokenRes.json() as { access_token: string; refresh_token?: string; expires_in?: number }

  const supabase = createClient(supabaseUrl, serviceKey)
  const saved = await supabase.from('user_integrations').upsert({
    user_id: sessionUser.id,
    provider: 'oura',
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token ?? null,
    expires_at: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000).toISOString() : null,
    scope: 'daily',
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,provider' })
  if (saved.error) return fail('persist')

  await supabase.from('users')
    .update({ oura_connected: true, updated_at: new Date().toISOString() })
    .eq('id', sessionUser.id)

  const response = NextResponse.redirect(new URL('/profile?oura=connected', request.url))
  response.cookies.set(OAUTH_STATE_COOKIE, '', { path: '/', maxAge: 0 })
  return response
}
