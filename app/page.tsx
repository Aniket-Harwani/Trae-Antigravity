import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col overflow-hidden">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #25D366 0%, transparent 70%)' }} />
        <div className="absolute top-1/2 -right-60 w-[500px] h-[500px] rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)' }} />
        <div className="absolute -bottom-40 left-1/3 w-[400px] h-[400px] rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #25D366 0%, transparent 70%)' }} />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-5 glass border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xl"
            style={{ background: 'linear-gradient(135deg,#25D366,#128C7E)' }}>
            👗
          </div>
          <span className="font-bold text-lg">WA Catalog</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="btn-ghost text-sm">Sign In</Link>
          <Link href="/register" className="btn-primary text-sm">Get Started Free</Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pt-20 pb-16">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium mb-6 glass border border-green-500/20 text-green-400">
          <span className="w-2 h-2 rounded-full bg-green-400 pulse-dot" />
          WhatsApp Business API Powered
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6 max-w-4xl">
          Sell Clothes on{' '}
          <span className="gradient-text">WhatsApp</span>
          <br />Automatically
        </h1>

        <p className="text-gray-400 text-lg md:text-xl max-w-2xl mb-10 leading-relaxed">
          Upload your clothing catalog once. When customers message you, our bot
          instantly shows your categories, sends product images with prices, and
          handles everything — 24/7, automatically.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <Link href="/register" className="btn-primary text-base px-8 py-4">
            🚀 Start for Free
          </Link>
          <a href="#how" className="btn-ghost text-base px-8 py-4">
            See How It Works
          </a>
        </div>

        {/* Mock phone */}
        <div className="relative w-72 mx-auto select-none">
          <div className="glass rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
            {/* Phone header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5"
              style={{ background: 'rgba(37,211,102,0.08)' }}>
              <div className="w-8 h-8 rounded-full bg-green-500/30 flex items-center justify-center text-sm">👗</div>
              <div className="text-left">
                <p className="text-xs font-semibold text-green-400">Fashion Store</p>
                <p className="text-[10px] text-gray-500">online</p>
              </div>
            </div>
            {/* Chat messages */}
            <div className="p-3 space-y-2 text-left text-xs">
              <div className="glass rounded-xl rounded-tl-none px-3 py-2 max-w-[85%]">
                <p className="text-gray-300">Hi, I want to see your collection</p>
              </div>
              <div className="ml-auto max-w-[90%] rounded-xl rounded-tr-none px-3 py-2"
                style={{ background: 'rgba(37,211,102,0.15)', border: '1px solid rgba(37,211,102,0.2)' }}>
                <p className="text-green-300 font-semibold mb-1">👗 Fashion Store</p>
                <p className="text-gray-300 mb-2">Welcome! Choose a category 👇</p>
                <div className="space-y-1">
                  {['👗 Sarees','👕 Kurtas','🛍️ Lehengas'].map(c => (
                    <div key={c} className="bg-white/5 rounded-lg px-2 py-1 text-[10px] text-gray-300">{c}</div>
                  ))}
                </div>
              </div>
              <div className="glass rounded-xl rounded-tl-none px-3 py-2 max-w-[60%]">
                <p className="text-gray-300">Sarees 👗</p>
              </div>
              <div className="ml-auto max-w-[90%] rounded-xl rounded-tr-none overflow-hidden"
                style={{ border: '1px solid rgba(37,211,102,0.2)' }}>
                <div className="h-20 bg-gradient-to-br from-purple-900/40 to-green-900/20 flex items-center justify-center">
                  <span className="text-3xl">🥻</span>
                </div>
                <div className="px-3 py-2" style={{ background: 'rgba(37,211,102,0.1)' }}>
                  <p className="text-green-300 font-semibold text-[10px]">Banarasi Silk Saree</p>
                  <p className="text-gray-400 text-[10px]">💰 ₹4,500</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features */}
      <section id="how" className="relative z-10 px-6 md:px-12 py-20 max-w-6xl mx-auto w-full">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
          Everything you need to sell on WhatsApp
        </h2>
        <p className="text-gray-400 text-center mb-14 max-w-xl mx-auto">
          One platform to manage your catalog and automate customer conversations
        </p>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: '📸', title: 'Upload Images', desc: 'Upload product photos directly. We host them on Cloudflare R2 — fast, globally distributed, no extra cost.' },
            { icon: '🤖', title: 'Auto Bot Replies', desc: 'The bot sends your category menu instantly when anyone messages. They pick a category, get all images with prices.' },
            { icon: '📊', title: 'Track Everything', desc: 'See how many customers interacted, which categories are popular, and conversation history.' },
            { icon: '🗂️', title: '15+ Categories', desc: 'Organise your catalog into unlimited categories — Sarees, Kurtas, Lehengas, Suits, and more.' },
            { icon: '💬', title: 'Smart Pagination', desc: 'Too many products? Customers can tap "See More" to load the next batch of images without confusion.' },
            { icon: '⚙️', title: 'Easy Setup', desc: 'Enter your WhatsApp Business API credentials once. Everything works automatically — no coding needed.' },
          ].map(f => (
            <div key={f.title} className="glass rounded-2xl p-6 hover:border-green-500/20 transition-all duration-300 group">
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="font-semibold text-white mb-2 group-hover:text-green-400 transition-colors">{f.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-6 py-20 text-center">
        <div className="glass rounded-3xl max-w-2xl mx-auto px-8 py-14 border border-green-500/15"
          style={{ background: 'rgba(37,211,102,0.04)' }}>
          <h2 className="text-3xl font-bold mb-4">Ready to automate your shop?</h2>
          <p className="text-gray-400 mb-8">Set up in under 10 minutes. No credit card required.</p>
          <Link href="/register" className="btn-primary text-base px-10 py-4 inline-block">
            Create Free Account →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 px-6 py-6 text-center text-gray-600 text-sm">
        © 2025 WA Catalog. Built for cloth shops 👗
      </footer>
    </div>
  )
}
