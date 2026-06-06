'use client'
import { useSession, signOut } from 'next-auth/react'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { LayoutDashboard, Users, ShieldCheck, LogOut, ArrowLeft } from 'lucide-react'

const adminNav = [
  { href: '/admin',       label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users',    icon: Users },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const pathname = usePathname()

  // Don't wrap the admin login page itself in the auth layout
  const isLoginPage = pathname === '/admin/login'

  useEffect(() => {
    if (isLoginPage) return
    if (status === 'loading') return
    // Not logged in → go to admin login (not user login)
    if (!session) { router.push('/admin/login'); return }
    // Logged in but not admin → go to user dashboard
    if ((session.user as any)?.role !== 'ADMIN') { router.push('/dashboard'); return }
  }, [session, status, router, isLoginPage])

  // Render login page without the sidebar
  if (isLoginPage) return <>{children}</>

  // Loading spinner or role mismatch
  if (status === 'loading' || !session || (session.user as any)?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex">
      {/* Purple-accented sidebar */}
      <aside className="hidden md:flex flex-col w-56 shrink-0 border-r sticky top-0 h-screen"
        style={{ borderColor: 'rgba(124,58,237,0.15)', background: 'rgba(124,58,237,0.04)' }}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b" style={{ borderColor: 'rgba(124,58,237,0.15)' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg,#7c3aed,#4f46e5)' }}>
            <ShieldCheck size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-white">Admin Panel</p>
            <p className="text-[10px] text-purple-400 truncate">{(session.user as any)?.email}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {adminNav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/admin' && pathname.startsWith(href))
            return (
              <Link key={href} href={href}
                className="nav-item"
                style={active ? {
                  background: 'rgba(124,58,237,0.15)',
                  color: '#a78bfa',
                  border: '1px solid rgba(124,58,237,0.3)',
                } : {}}>
                <Icon size={18} />
                {label}
              </Link>
            )
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-3 space-y-1 border-t" style={{ borderColor: 'rgba(124,58,237,0.15)' }}>
          <Link href="/dashboard" className="nav-item">
            <ArrowLeft size={18} />
            User Dashboard
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: `${window.location.origin}/admin/login` })}
            className="nav-item w-full text-red-400 hover:bg-red-500/10 hover:text-red-300">
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-6 md:p-8 animate-fadeIn">
        {/* Admin badge */}
        <div className="flex items-center gap-2 mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
            style={{ background: 'rgba(124,58,237,0.15)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }}>
            <ShieldCheck size={12} /> Admin Mode
          </span>
        </div>
        {children}
      </main>
    </div>
  )
}
