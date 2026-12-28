import { NextResponse } from 'next/server'
import { isUser, requireUser } from '@/lib/dare/http'
import { newOAuthState, OAUTH_STATE_COOKIE, oauthCookieOptions } from '@/lib/dare/oauth-state'
import { buildOuraAuthUrl } from '@/lib/oura'

export async function GET(request: Request) {
  const user = await requireUser()
  if (!isUser(user)) return NextResponse.redirect(new URL('/login?next=/profile', request.url))
  if (!process.env.OURA_CLIENT_ID || !process.env.OURA_CLIENT_SECRET) {
    return NextResponse.redirect(new URL('/profile?oura=error&reason=not_configured', request.url))
  }
  const state = newOAuthState()
  const response = NextResponse.redirect(buildOuraAuthUrl(state))
  response.cookies.set(OAUTH_STATE_COOKIE, `${state}:${user.id}`, oauthCookieOptions())
  return response
}
