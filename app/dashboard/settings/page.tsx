'use client'
import { useState, useEffect } from 'react'
import { Save, Eye, EyeOff, CheckCircle, AlertCircle, XCircle, Loader, X } from 'lucide-react'

interface Config {
  phoneNumberId: string
  verifyToken: string
  businessAccountId: string
  shopName: string
  welcomeMessage: string
  hasAccessToken: boolean
  verified: boolean
}

// ─── Flow for Credentials Section ───────────────────────────────────────────
// idle → saving → (if meta ok) otp_send → otp_sent → otp_verifying → done
// idle → saving → (if meta fail) cred_error
type CredStep = 'idle' | 'saving' | 'cred_ok' | 'cred_error' | 'otp_sending' | 'otp_sent' | 'otp_verifying' | 'done'

export default function SettingsPage() {
  const [config, setConfig] = useState<Config | null>(null)
  const [loading, setLoading] = useState(true)

  // ── Credentials form ────────────────────────────────────────────────────────
  const [creds, setCreds] = useState({
    phoneNumberId: '', accessToken: '', verifyToken: '', businessAccountId: ''
  })
  const [showToken, setShowToken] = useState(false)
  const [credStep, setCredStep] = useState<CredStep>('idle')
  const [credResult, setCredResult] = useState<{
    valid: boolean; error?: string; phoneNumber?: string; verifiedName?: string
  } | null>(null)

  // ── OTP inline (inside credentials section) ──────────────────────────────────
  const [otpPhone, setOtpPhone] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpError, setOtpError] = useState('')

  // ── Bot customization form ───────────────────────────────────────────────────
  const [bot, setBot] = useState({ shopName: '', welcomeMessage: '' })
  const [botSaving, setBotSaving] = useState(false)
  const [botResult, setBotResult] = useState<'idle' | 'saved' | 'error'>('idle')

  const reload = () => {
    fetch('/api/settings').then(r => r.json()).then(d => {
      setLoading(false)
      if (d) {
        setConfig(d)
        setCreds(c => ({
          ...c,
          phoneNumberId: d.phoneNumberId,
          verifyToken: d.verifyToken,
          businessAccountId: d.businessAccountId ?? '',
        }))
        setBot({ shopName: d.shopName, welcomeMessage: d.welcomeMessage })
        if (d.verified) setCredStep('done')
      }
    })
  }
  useEffect(() => { reload() }, [])

  // ─── Step 1: Save credentials + auto-test ────────────────────────────────────
  const handleSaveCredentials = async () => {
    if (!creds.phoneNumberId || !creds.verifyToken) {
      setCredResult({ valid: false, error: 'Phone Number ID and Verify Token are required' })
      setCredStep('cred_error')
      return
    }
    setCredStep('saving')
    setCredResult(null)
    setOtpError('')

    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(creds),
    })
    const data = await res.json()

    if (!res.ok) {
      setCredResult({ valid: false, error: data.error ?? 'Failed to save' })
      setCredStep('cred_error')
      return
    }

    setCredResult(data.credentialTest)
    setCreds(c => ({ ...c, accessToken: '' })) // clear token from UI

    if (data.credentialTest?.valid) {
      // Meta API test passed + saved to DB → now need OTP
      setCredStep('cred_ok')
      reload()
    } else {
      // Credentials failed Meta API — DB was NOT modified, old credentials preserved
      setCredStep('cred_error')
    }
  }

  // ─── Step 2: Send OTP ────────────────────────────────────────────────────────
  const handleSendOtp = async () => {
    if (!otpPhone.trim()) { setOtpError('Enter a phone number'); return }
    setOtpError('')
    setCredStep('otp_sending')
    const res = await fetch('/api/whatsapp/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testPhone: otpPhone }),
    })
    const data = await res.json()
    if (!res.ok) { setOtpError(data.error ?? 'Failed to send OTP'); setCredStep('cred_ok'); return }
    setCredStep('otp_sent')
  }

  // ─── Step 3: Verify OTP ──────────────────────────────────────────────────────
  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) { setOtpError('Enter the OTP'); return }
    setOtpError('')
    setCredStep('otp_verifying')
    const res = await fetch('/api/whatsapp/send-otp', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp: otpCode }),
    })
    const data = await res.json()
    if (!res.ok) { setOtpError(data.error ?? 'Incorrect OTP'); setCredStep('otp_sent'); return }
    setCredStep('done')
    reload()
  }

  // ─── Bot Customization Save ───────────────────────────────────────────────────
  const handleSaveBot = async () => {
    setBotSaving(true)
    setBotResult('idle')
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bot),
    })
    setBotSaving(false)
    setBotResult(res.ok ? 'saved' : 'error')
    if (res.ok) setTimeout(() => setBotResult('idle'), 3000)
  }

  const webhookUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/api/webhook/whatsapp`
    : 'https://yourdomain.com/api/webhook/whatsapp'

  const isVerified = credStep === 'done' || config?.verified

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-gray-400 text-sm mt-1">Manage your WhatsApp API credentials and bot behaviour</p>
      </div>

      {/* Webhook URL */}
      <div className="glass rounded-2xl p-5 border border-green-500/15">
        <p className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-2">📡 Your Webhook URL</p>
        <p className="text-sm text-gray-400 mb-3">Paste this in Meta Developer App → WhatsApp → Configuration → Webhook:</p>
        <div className="flex items-center gap-2 bg-black/30 rounded-xl px-4 py-3">
          <code className="text-green-400 text-xs flex-1 break-all font-mono">{webhookUrl}</code>
          <button onClick={() => navigator.clipboard.writeText(webhookUrl)}
            className="text-xs text-gray-500 hover:text-white transition-colors shrink-0 px-2 py-1 bg-white/5 rounded-lg">
            Copy
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════
          SECTION 1 — WhatsApp API Credentials
          ════════════════════════════════════════════════════════════ */}
      <div className="glass rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2">📱 WhatsApp Business API</h2>
          {isVerified ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
              style={{ background: 'rgba(37,211,102,0.15)', color: '#25D366', border: '1px solid rgba(37,211,102,0.3)' }}>
              <CheckCircle size={11} /> Verified
            </span>
          ) : config?.hasAccessToken ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
              style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.25)' }}>
              <AlertCircle size={11} /> Unverified
            </span>
          ) : null}
        </div>

        <div className="p-6 space-y-4">
          {/* Inputs */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Phone Number ID *</label>
            <input id="set-phone-id" className="input-field" placeholder="1234567890123456"
              value={creds.phoneNumberId}
              onChange={e => { setCreds({ ...creds, phoneNumberId: e.target.value }); setCredStep('idle'); setCredResult(null) }}
              disabled={credStep === 'saving'} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Access Token{config?.hasAccessToken ? ' (leave blank to keep existing)' : ' *'}
            </label>
            <div className="relative">
              <input id="set-token" className="input-field pr-12"
                type={showToken ? 'text' : 'password'}
                placeholder={config?.hasAccessToken ? '••••••• (saved)' : 'EAAxxxxxxx...'}
                value={creds.accessToken}
                onChange={e => { setCreds({ ...creds, accessToken: e.target.value }); setCredStep('idle'); setCredResult(null) }}
                disabled={credStep === 'saving'} />
              <button type="button" onClick={() => setShowToken(!showToken)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                {showToken ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Verify Token *</label>
              <input id="set-verify" className="input-field" placeholder="my-secret-token"
                value={creds.verifyToken}
                onChange={e => { setCreds({ ...creds, verifyToken: e.target.value }); setCredStep('idle'); setCredResult(null) }}
                disabled={credStep === 'saving'} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Business Account ID</label>
              <input id="set-waba" className="input-field" placeholder="Optional"
                value={creds.businessAccountId}
                onChange={e => setCreds({ ...creds, businessAccountId: e.target.value })} />
            </div>
          </div>

          {/* ── Auto-test result ── */}
          {credResult && (
            <div className={`p-4 rounded-xl text-sm animate-fadeIn ${
              credResult.valid ? 'bg-green-500/8 border border-green-500/20' : 'bg-red-500/8 border border-red-500/20'
            }`}>
              {credResult.valid ? (
                <div>
                  <p className="text-green-400 font-semibold flex items-center gap-2 mb-1">
                    <CheckCircle size={15} /> API credentials verified ✓
                  </p>
                  {credResult.phoneNumber && <p className="text-gray-400 text-xs">Phone: {credResult.phoneNumber}</p>}
                  {credResult.verifiedName && <p className="text-gray-400 text-xs">Business: {credResult.verifiedName}</p>}
                  <p className="text-gray-500 text-xs mt-1">Complete OTP verification below to activate the bot.</p>
                </div>
              ) : (
                <div>
                  <p className="text-red-400 flex items-center gap-2 font-semibold mb-1">
                    <XCircle size={15} /> Credentials failed — database not changed
                  </p>
                  <p className="text-red-300 text-xs mb-1">{credResult.error}</p>
                  {config?.verified && (
                    <p className="text-gray-400 text-xs mt-1 flex items-center gap-1">
                      <CheckCircle size={11} className="text-green-500" />
                      Your previous verified credentials are still active and the bot is still running.
                    </p>
                  )}
                  {config?.hasAccessToken && !config?.verified && (
                    <p className="text-gray-500 text-xs mt-1">
                      Your previous saved credentials are unchanged in the database.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── OTP VERIFICATION (inline, appears after successful credential test) ── */}
          {(credStep === 'cred_ok' || credStep === 'otp_sending' || credStep === 'otp_sent' || credStep === 'otp_verifying') && (
            <div className="p-5 rounded-xl border animate-fadeIn"
              style={{ background: 'rgba(124,58,237,0.06)', borderColor: 'rgba(124,58,237,0.2)' }}>
              <p className="text-sm font-semibold text-purple-300 mb-1">🔐 Verify ownership via OTP</p>
              <p className="text-xs text-gray-400 mb-4">
                Enter a phone number to receive a WhatsApp message — this confirms your bot can actually send messages.
              </p>

              {/* Phone input + Send OTP */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Recipient Phone (with country code, e.g. 919876543210)
                </label>
                <div className="flex gap-2">
                  <input className="input-field flex-1 text-sm" placeholder="919876543210"
                    value={otpPhone}
                    onChange={e => { setOtpPhone(e.target.value); setOtpError('') }}
                    disabled={credStep === 'otp_sending' || credStep === 'otp_sent' || credStep === 'otp_verifying'} />
                  <button onClick={handleSendOtp}
                    disabled={credStep === 'otp_sending' || credStep === 'otp_sent' || credStep === 'otp_verifying'}
                    className="btn-primary text-sm px-4 py-2 flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
                    style={{ background: 'linear-gradient(135deg,#7c3aed,#4f46e5)' }}>
                    {credStep === 'otp_sending' ? <Loader size={14} className="animate-spin" /> : null}
                    {credStep === 'otp_sending' ? 'Sending...' : credStep === 'otp_sent' || credStep === 'otp_verifying' ? '✓ Sent' : 'Send OTP'}
                  </button>
                </div>
              </div>

              {/* OTP code input — shown after OTP sent */}
              {(credStep === 'otp_sent' || credStep === 'otp_verifying') && (
                <div className="mt-3 animate-fadeIn">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Enter the 6-digit OTP from WhatsApp
                  </label>
                  <div className="flex gap-2">
                    <input className="input-field flex-1 text-center text-lg tracking-[0.4em] font-mono"
                      maxLength={6} placeholder="000000"
                      value={otpCode}
                      onChange={e => { setOtpCode(e.target.value.replace(/\D/g, '')); setOtpError('') }} />
                    <button onClick={handleVerifyOtp}
                      disabled={credStep === 'otp_verifying'}
                      className="btn-primary text-sm px-5 flex items-center gap-2 disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#7c3aed,#4f46e5)' }}>
                      {credStep === 'otp_verifying' ? <Loader size={14} className="animate-spin" /> : null}
                      {credStep === 'otp_verifying' ? 'Verifying...' : 'Confirm'}
                    </button>
                    <button onClick={() => { setCredStep('cred_ok'); setOtpCode(''); setOtpError('') }}
                      className="p-2 hover:bg-white/5 rounded-lg text-gray-500 transition-colors">
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}

              {otpError && (
                <p className="mt-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {otpError}
                </p>
              )}
            </div>
          )}

          {/* ── Verified success state ── */}
          {credStep === 'done' && (
            <div className="p-4 rounded-xl bg-green-500/8 border border-green-500/20 flex items-center gap-3 animate-fadeIn">
              <CheckCircle size={20} className="text-green-400 shrink-0" />
              <div>
                <p className="text-green-300 font-semibold text-sm">WhatsApp bot is active! 🎉</p>
                <p className="text-gray-500 text-xs mt-0.5">Your credentials are saved and verified via OTP.</p>
              </div>
              <button onClick={() => { setCredStep('idle'); setCredResult(null) }}
                className="ml-auto text-xs text-gray-600 hover:text-gray-400 transition-colors">
                Edit
              </button>
            </div>
          )}
        </div>

        {/* Save Credentials button */}
        {credStep !== 'done' && (
          <div className="px-6 pb-6">
            <button id="save-credentials" onClick={handleSaveCredentials}
              disabled={credStep === 'saving' || credStep === 'otp_sending' || credStep === 'otp_sent' || credStep === 'otp_verifying'}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50">
              {credStep === 'saving'
                ? <><Loader size={18} className="animate-spin" /> Saving & verifying with Meta...</>
                : <><Save size={18} /> Save Credentials</>
              }
            </button>
            <p className="text-center text-xs text-gray-600 mt-2">
              Credentials are automatically tested with Meta API on save. OTP confirmation is then required to activate the bot.
            </p>
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════════
          SECTION 2 — Bot Customization (independent save)
          ════════════════════════════════════════════════════════════ */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5">
          <h2 className="font-semibold">🤖 Bot Customization</h2>
          <p className="text-xs text-gray-500 mt-0.5">Customize how your bot greets customers</p>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Shop Name</label>
            <input id="set-shopname" className="input-field" placeholder="My Fashion Store"
              value={bot.shopName} onChange={e => { setBot({ ...bot, shopName: e.target.value }); setBotResult('idle') }} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Welcome Message</label>
            <textarea id="set-welcome" className="input-field resize-none" rows={4}
              placeholder="Welcome! 👗 Please choose a category to explore our collection."
              value={bot.welcomeMessage}
              onChange={e => { setBot({ ...bot, welcomeMessage: e.target.value }); setBotResult('idle') }} />
            <p className="text-xs text-gray-600 mt-1">This is the first message customers see when they message you.</p>
          </div>

          {botResult === 'saved' && (
            <div className="p-3 rounded-xl bg-green-500/8 border border-green-500/20 text-green-400 text-sm flex items-center gap-2 animate-fadeIn">
              <CheckCircle size={15} /> Bot customization saved!
            </div>
          )}
          {botResult === 'error' && (
            <div className="p-3 rounded-xl bg-red-500/8 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
              <XCircle size={15} /> Failed to save. Set up WhatsApp credentials first.
            </div>
          )}
        </div>

        <div className="px-6 pb-6">
          <button id="save-bot" onClick={handleSaveBot} disabled={botSaving}
            className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50">
            {botSaving
              ? <><Loader size={18} className="animate-spin" /> Saving...</>
              : botResult === 'saved'
              ? <><CheckCircle size={18} /> Saved!</>
              : <><Save size={18} /> Save Bot Settings</>
            }
          </button>
        </div>
      </div>

      {/* Setup Guide */}
      <div className="glass rounded-2xl p-6 border border-white/5">
        <h2 className="font-semibold mb-4">📘 Setup Guide</h2>
        <ol className="space-y-3 text-sm text-gray-400">
          {[
            'Go to developers.facebook.com → create a Business App',
            'Add the "WhatsApp" product to your app',
            'Go to WhatsApp → Getting Started — copy Phone Number ID, generate Access Token',
            'Paste credentials above → click "Save Credentials" — they\'re tested with Meta API instantly',
            'If valid: enter any phone number to receive an OTP via WhatsApp → confirm ownership',
            'Add the Webhook URL (above) to Meta → WhatsApp → Configuration',
            'Subscribe to "messages" webhook field — bot is now live!',
          ].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'rgba(37,211,102,0.15)', color: '#25D366' }}>{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
