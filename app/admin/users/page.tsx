'use client'
import { useState, useEffect, useCallback } from 'react'
import { Search, Trash2, ShieldCheck, Shield, CheckCircle, XCircle, ChevronDown } from 'lucide-react'
import { useSession } from 'next-auth/react'

interface User {
  id: string; name: string | null; email: string; role: string; createdAt: string
  workspace: {
    name: string; products: number; categories: number; conversations: number
    shopName: string; hasWhatsappConfig: boolean
  } | null
}

export default function AdminUsersPage() {
  const { data: session } = useSession()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`)
    const data = await res.json()
    setUsers(Array.isArray(data) ? data : [])
    setLoading(false)
  }, [search])

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [load])

  const handleRoleChange = async (userId: string, newRole: string) => {
    setActionLoading(userId)
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: userId, role: newRole }),
    })
    setActionLoading(null)
    load()
  }

  const handleDelete = async (userId: string) => {
    setActionLoading(userId)
    await fetch(`/api/admin/users?id=${userId}`, { method: 'DELETE' })
    setActionLoading(null)
    setConfirmDelete(null)
    load()
  }

  const myId = (session?.user as any)?.id

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-gray-400 text-sm mt-1">{users.length} registered users</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input-field pl-9"
          placeholder="Search by name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Users table */}
      <div className="glass rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-gray-500">Loading...</div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-gray-500">No users found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {['User', 'Shop Name', 'Catalog', 'Conversations', 'WhatsApp', 'Role', 'Joined', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-white/3 transition-colors">
                    {/* User */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                          style={{ background: u.role === 'ADMIN' ? 'rgba(124,58,237,0.2)' : 'rgba(37,211,102,0.12)', color: u.role === 'ADMIN' ? '#a78bfa' : '#25D366' }}>
                          {(u.name ?? u.email)[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium">{u.name ?? '—'}</p>
                          <p className="text-xs text-gray-500 max-w-[160px] truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    {/* Shop */}
                    <td className="px-5 py-4 text-gray-300">{u.workspace?.shopName ?? '—'}</td>
                    {/* Catalog */}
                    <td className="px-5 py-4">
                      <p className="text-green-400 font-semibold">{u.workspace?.products ?? 0} <span className="text-gray-600 font-normal text-xs">items</span></p>
                      <p className="text-xs text-gray-600">{u.workspace?.categories ?? 0} categories</p>
                    </td>
                    {/* Conversations */}
                    <td className="px-5 py-4 text-gray-300">{u.workspace?.conversations ?? 0}</td>
                    {/* WhatsApp status */}
                    <td className="px-5 py-4">
                      {u.workspace?.hasWhatsappConfig ? (
                        <span className="badge-green flex items-center gap-1 w-fit"><CheckCircle size={12} /> Active</span>
                      ) : (
                        <span className="badge-gray flex items-center gap-1 w-fit"><XCircle size={12} /> Not set</span>
                      )}
                    </td>
                    {/* Role */}
                    <td className="px-5 py-4">
                      {u.id === myId ? (
                        <span className="badge-green flex items-center gap-1 w-fit">
                          <ShieldCheck size={12} /> You
                        </span>
                      ) : (
                        <select
                          value={u.role}
                          disabled={!!actionLoading}
                          onChange={e => handleRoleChange(u.id, e.target.value)}
                          className="text-xs rounded-lg px-2 py-1 border outline-none cursor-pointer transition-all"
                          style={{
                            background: u.role === 'ADMIN' ? 'rgba(124,58,237,0.15)' : 'rgba(255,255,255,0.05)',
                            borderColor: u.role === 'ADMIN' ? 'rgba(124,58,237,0.4)' : 'rgba(255,255,255,0.1)',
                            color: u.role === 'ADMIN' ? '#a78bfa' : '#9ca3af',
                          }}>
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      )}
                    </td>
                    {/* Joined */}
                    <td className="px-5 py-4 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-4">
                      {u.id !== myId && (
                        confirmDelete === u.id ? (
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleDelete(u.id)}
                              disabled={!!actionLoading}
                              className="text-xs text-red-400 hover:text-red-300 font-semibold">
                              Confirm
                            </button>
                            <button onClick={() => setConfirmDelete(null)} className="text-xs text-gray-500 hover:text-gray-300">
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDelete(u.id)}
                            disabled={!!actionLoading}
                            className="p-2 hover:bg-red-500/10 rounded-lg transition-colors text-gray-500 hover:text-red-400">
                            <Trash2 size={15} />
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info box */}
      <div className="glass rounded-2xl p-5 border border-purple-500/15">
        <h3 className="font-semibold text-purple-300 mb-3 flex items-center gap-2">
          <Shield size={16} /> Access Control Info
        </h3>
        <ul className="space-y-2 text-sm text-gray-400">
          <li>• <strong className="text-white">USER</strong> — Can access their own dashboard, manage their own catalog, and configure their WhatsApp bot</li>
          <li>• <strong className="text-white">ADMIN</strong> — Full access to this admin panel + can see all users and platform stats</li>
          <li>• Deleting a user also deletes all their categories, products, conversations, and WhatsApp config (cascade delete)</li>
          <li>• To make yourself admin: register normally, then run <code className="text-purple-300 bg-purple-500/10 px-1 rounded">npx prisma studio</code> and manually set your role to ADMIN</li>
        </ul>
      </div>
    </div>
  )
}
