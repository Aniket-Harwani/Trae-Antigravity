'use client'
import { useEffect, useState } from 'react'
import { ShoppingBag, Tag, MessageCircle, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'

interface Stats {
  totalProducts: number
  totalCategories: number
  totalConversations: number
  recentConversations: { id: string; customerPhone: string; lastMessage: string | null; messageCount: number; updatedAt: string }[]
}

export default function DashboardPage() {
  const { data: session } = useSession()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasWhatsapp, setHasWhatsapp] = useState<boolean | null>(null) // null = loading

  useEffect(() => {
    Promise.all([
      fetch('/api/stats').then(r => r.json()),
      fetch('/api/settings').then(r => r.json()),
    ]).then(([s, cfg]) => {
      setStats(s)
      // Only show "Bot is Active" if credentials are FULLY verified via OTP
      // hasAccessToken alone is not enough — user must have passed OTP verification
      setHasWhatsapp(cfg?.verified === true)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  // Greeting based on time
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const userName = (session?.user as any)?.name?.split(' ')[0] ?? 'there'

  const statCards = [
    { icon: ShoppingBag, label: 'Total Products',  value: stats?.totalProducts ?? 0,  color: 'green',  href: '/dashboard/products' },
    { icon: Tag,         label: 'Categories',      value: stats?.totalCategories ?? 0, color: 'purple', href: '/dashboard/categories' },
    { icon: MessageCircle, label: 'Conversations', value: stats?.totalConversations ?? 0, color: 'blue', href: '/dashboard/conversations' },
  ]

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{greeting}, {userName} 👋</h1>
          <p className="text-gray-400 text-sm mt-1">Here&apos;s what&apos;s happening in your store.</p>
        </div>
        <Link href="/dashboard/products" className="btn-primary text-sm hidden sm:inline-flex items-center gap-2">
          + Add Product
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map(({ icon: Icon, label, value, color, href }) => (
          <Link key={label} href={href} className="stat-card group">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-1"
              style={{
                background: color === 'green' ? 'rgba(37,211,102,0.12)' :
                            color === 'purple' ? 'rgba(124,58,237,0.12)' : 'rgba(59,130,246,0.12)'
              }}>
              <Icon size={20} style={{
                color: color === 'green' ? '#25D366' : color === 'purple' ? '#a78bfa' : '#60a5fa'
              }} />
            </div>
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">{label}</p>
            <p className="text-3xl font-bold text-white">{loading ? '—' : value}</p>
            <p className="text-xs text-gray-500 group-hover:text-green-400 flex items-center gap-1 transition-colors">
              View all <ArrowRight size={12} />
            </p>
          </Link>
        ))}
      </div>

      {/* ⚡ Setup banner — only shown if WhatsApp is NOT configured yet */}
      {hasWhatsapp === false && (
        <div className="glass rounded-2xl p-5 border border-yellow-500/15 bg-yellow-500/5 animate-fadeIn">
          <div className="flex items-start gap-4">
            <span className="text-2xl">⚡</span>
            <div className="flex-1">
              <p className="font-semibold text-yellow-300 mb-1">Complete your setup</p>
              <p className="text-sm text-gray-400 mb-3">
                Add your WhatsApp Business API credentials to activate the bot. Your webhook URL is ready.
              </p>
              <Link href="/dashboard/settings" className="btn-primary text-xs px-4 py-2 inline-block">
                Go to Settings →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Connected indicator — once WhatsApp is configured */}
      {hasWhatsapp === true && (
        <div className="glass rounded-2xl p-4 border border-green-500/20 bg-green-500/5 flex items-center gap-3 animate-fadeIn">
          <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
            <span className="text-green-400 text-lg">✓</span>
          </div>
          <div>
            <p className="font-medium text-green-300 text-sm">WhatsApp Bot is Active</p>
            <p className="text-xs text-gray-500">Your bot is configured and responding to customer messages.</p>
          </div>
          <Link href="/dashboard/settings" className="ml-auto text-xs text-gray-500 hover:text-green-400 transition-colors shrink-0">
            Manage →
          </Link>
        </div>
      )}

      {/* Recent conversations */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <h2 className="font-semibold">Recent Conversations</h2>
          <Link href="/dashboard/conversations" className="text-xs text-green-400 hover:text-green-300 transition-colors">
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="p-8 text-center text-gray-500 text-sm">Loading...</div>
        ) : !stats?.recentConversations.length ? (
          <div className="p-10 text-center">
            <MessageCircle size={36} className="text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">No conversations yet. Once customers message you, they&apos;ll appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {stats.recentConversations.map(c => (
              <div key={c.id} className="flex items-center gap-4 px-6 py-3 hover:bg-white/3 transition-colors">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0"
                  style={{ background: 'rgba(37,211,102,0.12)', color: '#25D366' }}>
                  {c.customerPhone.slice(-2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">+{c.customerPhone}</p>
                  <p className="text-xs text-gray-500 truncate">{c.lastMessage ?? 'Viewed catalog'}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-gray-500">{c.messageCount} msgs</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { href: '/dashboard/categories',    emoji: '🗂️', label: 'Manage Categories' },
          { href: '/dashboard/products',      emoji: '👗', label: 'Add Products' },
          { href: '/dashboard/settings',      emoji: '⚙️', label: 'WhatsApp Setup' },
          { href: '/dashboard/conversations', emoji: '💬', label: 'Conversations' },
        ].map(q => (
          <Link key={q.href} href={q.href}
            className="glass rounded-xl p-4 flex flex-col items-center gap-2 text-center hover:border-green-500/20 transition-all duration-200 group">
            <span className="text-2xl">{q.emoji}</span>
            <p className="text-xs font-medium text-gray-400 group-hover:text-white transition-colors">{q.label}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
