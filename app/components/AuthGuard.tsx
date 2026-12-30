'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { welcomePath } from '@/lib/dare/auth-google'
import { flushPendingProfile } from '@/lib/dare/pending-profile'
import { profileIncomplete } from '@/lib/dare/profile'
import Navbar from './Navbar'

interface AuthGuardProps {
  children: React.ReactNode
  showNav?: boolean
}

export default function AuthGuard({ children, showNav = true }: AuthGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [loading, setLoading] = useState(true)
  const [username, setUsername] = useState<string>()
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const next = `${pathname}${typeof window === 'undefined' ? '' : window.location.search}`

    async function checkAuth() {
      await flushPendingProfile().catch(() => false)
      const me = await fetch('/api/me')
      if (me.ok) {
        const body = await me.json()
        if (profileIncomplete(body.user ?? {}) && pathname !== '/welcome') {
          router.replace(welcomePath(next))
          return
        }
        setUsername(body.user?.handle)
        setIsAdmin(body.user?.isAdmin === true)
        setLoading(false)
        return true
      }

      const config = await fetch('/api/config').then((response) => response.json()).catch(() => null)
      if (config?.devStore || !config?.supabase) {
        router.replace(`/login?next=${encodeURIComponent(next)}`)
        return
      }

      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.replace(`/login?next=${encodeURIComponent(next)}`)
        return
      }

      setUsername(session.user.email?.split('@')[0])
      setLoading(false)
      return false
    }

    let unsubscribe = () => {}
    let cancelled = false
    checkAuth().then((demoSession) => {
      if (cancelled || demoSession) return
      try {
        const supabase = createClient()
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!session) router.replace(`/login?next=${encodeURIComponent(next)}`)
        })
        unsubscribe = () => subscription.unsubscribe()
      } catch {
        router.replace(`/login?next=${encodeURIComponent(next)}`)
      }
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [pathname, router])

  if (loading) {
    return (
      <div className="dare-page flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="dare-spinner" />
          <span className="dare-muted text-sm">Loading</span>
        </div>
      </div>
    )
  }

  return (
    <>
      {showNav && <Navbar username={username} isAdmin={isAdmin} />}
      <div className={showNav ? 'dare-has-tabs' : undefined}>{children}</div>
    </>
  )
}
