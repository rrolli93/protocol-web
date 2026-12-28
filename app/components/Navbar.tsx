'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Wordmark from './Wordmark'

interface NavbarProps {
  username?: string
  isAdmin?: boolean
}

export default function Navbar({ isAdmin = false }: NavbarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const links = [
    { href: '/dashboard', label: 'Dares' },
    { href: '/create', label: '+ Dare' },
    ...(isAdmin ? [{ href: '/review', label: 'Review' }] : []),
    { href: '/profile', label: 'Profile' },
  ]

  async function handleSignOut() {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
    } catch {
      // Demo sessions do not use Supabase.
    }
    await fetch('/api/dev/session', { method: 'DELETE' }).catch(() => {})
    router.push('/')
    router.refresh()
  }

  return (
    <>
      <nav className="dare-nav" aria-label="Main">
        <div className="dare-topbar dare-shell">
          <Wordmark href="/dashboard" />
          <div className="hidden md:flex items-center gap-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? 'page' : undefined}
                className="text-sm font-semibold"
                style={{ color: pathname === link.href ? 'var(--dare-ink)' : 'var(--dare-muted)' }}
              >
                {link.label}
              </Link>
            ))}
            <button type="button" onClick={handleSignOut} className="dare-btn-ghost text-sm px-3" style={{ minHeight: 40 }}>
              Sign out
            </button>
          </div>
        </div>
      </nav>
      <nav className="dare-tabbar" aria-label="Mobile" style={{ gridTemplateColumns: isAdmin ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)' }}>
        <Link href="/dashboard" aria-current={pathname === '/dashboard' ? 'page' : undefined}>Dares</Link>
        <Link href="/create" className="dare-tab-create" aria-current={pathname === '/create' ? 'page' : undefined}>+ Dare</Link>
        {isAdmin && (
          <Link href="/review" aria-current={pathname === '/review' ? 'page' : undefined}>Review</Link>
        )}
        <Link href="/profile" aria-current={pathname === '/profile' ? 'page' : undefined}>Profile</Link>
      </nav>
    </>
  )
}
