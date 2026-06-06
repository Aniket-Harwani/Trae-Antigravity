'use client'
import { useSession, signOut } from 'next-auth/react'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import {
  LayoutDashboard, ShoppingBag, Tag, Settings, LogOut, MessageCircle, Menu, X
} from 'lucide-react'
import { useState } from 'react'

const navItems = [
  { href: '/dashboard',            label: 'Overview',    icon: LayoutDashboard },
  { href: '/dashboard/categories', label: 'Categories',  icon: Tag },
  { href: '/dashboard/products',   label: 'Products',    icon: ShoppingBag },
  { href: '/dashboard/conversations', label: 'Conversations', icon: MessageCircle },
  { href: '/dashboard/settings',   label: 'Settings',    icon: Settings },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-green-400/30 border-t-green-400 rounded-full animate-spin" />
      </div>
    )
  }

  const Sidebar = ({ mobile = false }) => (
    <div className={`flex flex-col h-full ${mobile ? '' : 'w-60'}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xl shrink-0"
          style={{ background: 'linear-gradient(135deg,#25D366,#128C7E)' }}>👗</div>
        <div>
          <p className="font-bold text-sm text-white">WA Catalog</p>
          <p className="text-[10px] text-gray-500 truncate max-w-[120px]">{(session?.user as any)?.email}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link key={href} href={href}
              onClick={() => setMobileOpen(false)}
              className={`nav-item ${active ? 'active' : ''}`}>
              <Icon size={18} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Webhook URL hint */}
      <div className="mx-3 mb-3 p-3 glass rounded-xl border border-white/5">
        <p className="text-[10px] text-gray-500 mb-1 font-semibold uppercase tracking-wider">Webhook URL</p>
        <p className="text-[10px] text-green-400 break-all font-mono">
          {typeof window !== 'undefined' ? window.location.origin : 'https://yourdomain.com'}/api/webhook/whatsapp
        </p>
      </div>

      {/* Sign out */}
      <div className="p-3 border-t border-white/5">
        <button onClick={() => signOut({ callbackUrl: `${window.location.origin}/login` })}
          className="nav-item w-full text-red-400 hover:bg-red-500/10 hover:text-red-300">
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-white/5 glass sticky top-0 h-screen">
        <Sidebar />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 glass border-r border-white/5 flex flex-col">
            <div className="flex justify-end p-4">
              <button onClick={() => setMobileOpen(false)} className="text-gray-400 hover:text-white">
                <X size={22} />
              </button>
            </div>
            <Sidebar mobile />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-white/5 glass sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <span className="text-xl">👗</span>
            <span className="font-bold text-sm">WA Catalog</span>
          </div>
          <button onClick={() => setMobileOpen(true)} className="text-gray-400 hover:text-white">
            <Menu size={22} />
          </button>
        </div>
        <main className="flex-1 p-4 md:p-8 animate-fadeIn">{children}</main>
      </div>
    </div>
  )
}
