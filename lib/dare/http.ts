import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { devStoreEnabled } from './flags'
import { applyAdminFlag } from './roles'
import { getRepo } from './runtime'
import type { User } from './types'

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status })
}

export function appOrigin(request: Request): string {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
  return new URL(request.url).origin
}

export async function currentUser(): Promise<User | null> {
  if (devStoreEnabled()) {
    const jar = await cookies()
    const id = jar.get('dare_dev_user')?.value
    if (!id) return null
    const user = await getRepo().getUser(id)
    return user ? applyAdminFlag(user, user.email) : null
  }

  let data: { user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> | null } | null }
  try {
    const { createSupabaseServer } = await import('@/lib/supabase/server')
    const supabase = await createSupabaseServer()
    const result = await supabase.auth.getUser()
    data = result.data
  } catch {
    return null
  }
  if (!data.user) return null
  const repo = getRepo()
  const existing = await repo.getUser(data.user.id)
  const { applySignupProfile, blankUser, profileNeedsSave } = await import('./profile')
  const authEmail = data.user.email ?? ''
  const base = existing ?? blankUser({ id: data.user.id, email: authEmail, user_metadata: data.user.user_metadata })
  const user = applySignupProfile(base, {
    id: data.user.id,
    email: authEmail,
    user_metadata: data.user.user_metadata ?? null,
  })
  if (profileNeedsSave(existing, user)) {
    try {
      await repo.upsertUser(user)
    } catch {
      // The next authenticated request retries the profile write.
    }
  }
  return applyAdminFlag({ ...user, email: authEmail || user.email }, authEmail)
}

export async function requireUser(): Promise<User | NextResponse> {
  const user = await currentUser()
  if (!user) return json({ error: 'unauthorized' }, 401)
  return user
}

export function isUser(value: User | NextResponse): value is User {
  return !(value instanceof NextResponse)
}
