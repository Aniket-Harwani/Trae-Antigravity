'use client'
import { useState, useEffect } from 'react'
import { MessageCircle } from 'lucide-react'

interface Conv {
  id: string; customerPhone: string; lastMessage: string | null
  messageCount: number; updatedAt: string; createdAt: string
}

export default function ConversationsPage() {
  const [convs, setConvs] = useState<Conv[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/stats').then(r => r.json()).then(d => {
      setConvs(d.recentConversations ?? [])
      setLoading(false)
    })
  }, [])

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Conversations</h1>
        <p className="text-gray-400 text-sm mt-1">Customers who interacted with your WhatsApp bot</p>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : convs.length === 0 ? (
          <div className="p-16 text-center">
            <MessageCircle size={40} className="text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500">No conversations yet</p>
            <p className="text-gray-600 text-sm mt-1">Once customers message your WhatsApp number, they&apos;ll appear here</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {convs.map(c => (
              <div key={c.id} className="flex items-center gap-4 px-6 py-4 hover:bg-white/3 transition-colors">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ background: 'rgba(37,211,102,0.12)', color: '#25D366' }}>
                  {c.customerPhone.slice(-2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">+{c.customerPhone}</p>
                  <p className="text-sm text-gray-500 truncate">{c.lastMessage ?? 'Browsed catalog'}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm text-green-400">{c.messageCount} msgs</p>
                  <p className="text-xs text-gray-600">{new Date(c.updatedAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
