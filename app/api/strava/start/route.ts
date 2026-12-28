import { NextResponse } from 'next/server'
import { isUser, requireUser } from '@/lib/dare/http'
import { newOAuthState, OAUTH_STATE_COOKIE, oauthCookieOptions } from '@/lib/dare/oauth-state'
import { buildStravaAuthUrl, stravaClientId } from '@/lib/strava'

export async function GET(request: Request) {
  const user = await requireUser()
  if (!isUser(user)) return NextResponse.redirect(new URL('/login?next=/profile', request.url))
  if (!stravaClientId() || !process.env.STRAVA_CLIENT_SECRET) {
    return NextResponse.redirect(new URL('/profile?strava=error&reason=not_configured', request.url))
  }
  const state = newOAuthState()
  const response = NextResponse.redirect(buildStravaAuthUrl(state))
  response.cookies.set(OAUTH_STATE_COOKIE, state, oauthCookieOptions())
  return response
}
