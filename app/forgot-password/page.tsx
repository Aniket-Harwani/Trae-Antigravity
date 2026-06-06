'use client'
import { useState } from 'react'
import Link from 'next/link'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ mode: string; token?: string } | null>(null)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setLoading(true)
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error ?? 'Failed'); return }
    setResult(data)
  }

  const resetUrl = result?.token
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/reset-password?token=${result.token}`
    : null

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-80 h-80 rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, #25D366, transparent 70%)' }} />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl"
              style={{ background: 'linear-gradient(135deg,#25D366,#128C7E)' }}>👗</div>
            <span className="font-bold text-lg">WA Catalog</span>
          </Link>
          <h1 className="text-2xl font-bold">Forgot Password</h1>
          <p className="text-gray-400 text-sm mt-1">Enter your email to get a reset link</p>
        </div>

        <div className="glass rounded-2xl p-8">
          {result ? (
            <div className="text-center space-y-4">
              <div className="text-5xl">✅</div>
              {result.mode === 'email' && (
                <>
                  <p className="font-semibold text-green-400">Check your email!</p>
                  <p className="text-sm text-gray-400">We sent a password reset link to <strong>{email}</strong>. It expires in 1 hour.</p>
                </>
              )}
              {result.mode === 'dev' && resetUrl && (
                <>
                  <p className="font-semibold text-yellow-400">Dev Mode — No email configured</p>
                  <p className="text-xs text-gray-400 mb-3">Copy this link to reset your password:</p>
                  <div className="bg-black/30 rounded-xl p-3 text-left">
                    <code className="text-green-400 text-xs break-all">{resetUrl}</code>
                  </div>
                  <Link href={resetUrl} className="btn-primary text-sm block text-center">
                    Go to Reset Page →
                  </Link>
                  <p className="text-xs text-gray-600 mt-2">
                    To enable email: add SMTP_HOST, SMTP_USER, SMTP_PASS to .env
                  </p>
                </>
              )}
              {result.mode === 'sent' && (
                <p className="text-gray-400 text-sm">If an account exists with that email, you&apos;ll receive a reset link.</p>
              )}
              <Link href="/login" className="btn-ghost text-sm block text-center mt-4">Back to Login</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                <input
                  id="forgot-email"
                  type="email" required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                />
              </div>
              {error && <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
              <button id="forgot-submit" type="submit" disabled={loading}
                className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50">
                {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
              <p className="text-center text-sm text-gray-500">
                Remember it?{' '}
                <Link href="/login" className="text-green-400 hover:text-green-300 font-medium">Sign in</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
