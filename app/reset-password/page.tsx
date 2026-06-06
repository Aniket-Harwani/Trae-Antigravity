'use client'
import { useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

function ResetContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  if (!token) return (
    <div className="text-center">
      <p className="text-red-400 mb-4">Invalid reset link — no token found.</p>
      <Link href="/forgot-password" className="btn-primary text-sm">Request New Link</Link>
    </div>
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return }
    setLoading(true)
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password: form.password }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error ?? 'Failed'); return }
    setDone(true)
    setTimeout(() => router.push('/login'), 3000)
  }

  if (done) return (
    <div className="text-center space-y-4">
      <div className="text-5xl">🎉</div>
      <p className="font-semibold text-green-400">Password reset successfully!</p>
      <p className="text-gray-400 text-sm">Redirecting you to login in 3 seconds...</p>
      <Link href="/login" className="btn-primary text-sm block text-center">Go to Login →</Link>
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">New Password</label>
        <input id="reset-password" type="password" required minLength={6}
          value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
          className="input-field" placeholder="Min 6 characters" />
      </div>
      <div>
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Confirm Password</label>
        <input id="reset-confirm" type="password" required
          value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })}
          className="input-field" placeholder="Repeat new password" />
      </div>
      {error && <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
      <button id="reset-submit" type="submit" disabled={loading}
        className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50">
        {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
        {loading ? 'Resetting...' : 'Set New Password →'}
      </button>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-80 h-80 rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, #7c3aed, transparent 70%)' }} />
      </div>
      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl"
              style={{ background: 'linear-gradient(135deg,#25D366,#128C7E)' }}>👗</div>
            <span className="font-bold text-lg">WA Catalog</span>
          </Link>
          <h1 className="text-2xl font-bold">Set New Password</h1>
          <p className="text-gray-400 text-sm mt-1">Choose a strong password for your account</p>
        </div>
        <div className="glass rounded-2xl p-8">
          <Suspense fallback={<div className="text-center text-gray-500">Loading...</div>}>
            <ResetContent />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
