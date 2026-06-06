'use client'
import { useEffect, useState } from 'react'
import { Users, ShoppingBag, Tag, MessageCircle, TrendingUp, CheckCircle, XCircle } from 'lucide-react'

interface AdminStats {
  totalUsers: number
  totalWorkspaces: number
  totalProducts: number
  totalCategories: number
  totalConversations: number
  recentUsers: {
    id: string; name: string | null; email: string; role: string; createdAt: string
    workspace: {
      name: string; products: number; categories: number; conversations: number
      shopName: string; hasWhatsappConfig: boolean
    } | null
  }[]
}

export default function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/stats')
      .then(r => r.json())
      .then(d => { setStats(d); setLoading(false) })
  }, [])

  const cards = [
    { icon: Users,         label: 'Total Users',         value: stats?.totalUsers,         color: '#a78bfa', bg: 'rgba(124,58,237,0.12)' },
    { icon: ShoppingBag,   label: 'Total Products',       value: stats?.totalProducts,       color: '#25D366', bg: 'rgba(37,211,102,0.12)' },
    { icon: Tag,           label: 'Total Categories',     value: stats?.totalCategories,     color: '#60a5fa', bg: 'rgba(59,130,246,0.12)' },
    { icon: MessageCircle, label: 'Total Conversations',  value: stats?.totalConversations,  color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Platform Overview</h1>
        <p className="text-gray-400 text-sm mt-1">All users and data across every workspace</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="glass rounded-2xl p-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
              style={{ background: bg }}>
              <Icon size={20} style={{ color }} />
            </div>
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">{label}</p>
            <p className="text-3xl font-bold mt-1">{loading ? '—' : value ?? 0}</p>
          </div>
        ))}
      </div>

      {/* Recent Users Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="font-semibold">Recent Registered Users</h2>
          <a href="/admin/users" className="text-xs text-purple-400 hover:text-purple-300">View all →</a>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Shop</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Products</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">WhatsApp</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(stats?.recentUsers ?? []).map(u => (
                  <tr key={u.id} className="hover:bg-white/3 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-medium">{u.name ?? '—'}</p>
                      <p className="text-xs text-gray-500">{u.email}</p>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      {u.workspace?.shopName ?? '—'}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-green-400 font-semibold">{u.workspace?.products ?? 0}</span>
                      <span className="text-gray-600 text-xs"> products</span>
                    </td>
                    <td className="px-6 py-4">
                      {u.workspace?.hasWhatsappConfig ? (
                        <span className="flex items-center gap-1 text-green-400 text-xs">
                          <CheckCircle size={14} /> Connected
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-gray-500 text-xs">
                          <XCircle size={14} /> Not set up
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Platform Health */}
      <div className="glass rounded-2xl p-6">
        <h2 className="font-semibold mb-4">⚡ Platform Info</h2>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-400">
          {[
            { label: 'Database', value: 'SQLite (dev) — switch to PostgreSQL for production' },
            { label: 'Image Storage', value: process.env.R2_ACCOUNT_ID !== 'your-cloudflare-account-id' ? '☁️ Cloudflare R2 (active)' : '📁 Local /public/uploads (dev mode)' },
            { label: 'Session Store', value: 'In-memory Map (resets on restart — use Redis in production)' },
            { label: 'WhatsApp API', value: 'Meta Cloud API v19.0 — per-workspace credentials' },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</span>
              <span className="text-white">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
