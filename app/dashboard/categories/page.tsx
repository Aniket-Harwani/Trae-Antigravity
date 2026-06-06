'use client'
import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, ChevronRight } from 'lucide-react'
import Link from 'next/link'

const EMOJIS = ['👗','👕','🧣','🧤','🧥','👔','👖','🩱','🩲','🩳','👘','🥻','🩴','👠','👡','💍','🎀','🧢','👒','⌚']

interface Category {
  id: string
  name: string
  description: string | null
  emoji: string
  _count: { products: number }
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'add' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState({ name: '', description: '', emoji: '👗' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const res = await fetch('/api/categories')
    const data = await res.json()
    setCategories(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => { setForm({ name: '', description: '', emoji: '👗' }); setModal('add') }
  const openEdit = (cat: Category) => { setEditing(cat); setForm({ name: cat.name, description: cat.description ?? '', emoji: cat.emoji }); setModal('edit') }

  const handleSave = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    if (modal === 'add') {
      await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    } else if (editing) {
      await fetch('/api/categories', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editing.id, ...form }) })
    }
    setSaving(false)
    setModal(null)
    load()
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" and all its products?`)) return
    await fetch(`/api/categories?id=${id}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-gray-400 text-sm mt-1">Organise your catalog into clothing categories</p>
        </div>
        <button id="add-category-btn" onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={18} /> Add Category
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass rounded-2xl h-24 animate-pulse" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="glass rounded-2xl p-16 text-center">
          <p className="text-5xl mb-4">🗂️</p>
          <p className="text-white font-semibold mb-2">No categories yet</p>
          <p className="text-gray-400 text-sm mb-6">Create your first category to start organising your products</p>
          <button onClick={openAdd} className="btn-primary text-sm">+ Create Category</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categories.map(cat => (
            <div key={cat.id} className="glass rounded-2xl p-5 group hover:border-green-500/20 transition-all duration-200">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0"
                    style={{ background: 'rgba(37,211,102,0.08)' }}>
                    {cat.emoji}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{cat.name}</p>
                    <p className="text-xs text-gray-500 truncate">{cat.description || 'No description'}</p>
                    <p className="text-xs text-green-400 mt-1">{cat._count.products} products</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(cat)} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => handleDelete(cat.id, cat.name)} className="p-2 hover:bg-red-500/10 rounded-lg transition-colors text-gray-400 hover:text-red-400">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <Link href={`/dashboard/products?categoryId=${cat.id}`}
                className="mt-3 flex items-center gap-1 text-xs text-gray-500 hover:text-green-400 transition-colors">
                View products <ChevronRight size={12} />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="glass rounded-2xl p-6 w-full max-w-md animate-fadeIn" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-5">{modal === 'add' ? 'Add Category' : 'Edit Category'}</h2>

            {/* Emoji picker */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Icon</label>
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map(e => (
                  <button key={e} onClick={() => setForm({ ...form, emoji: e })}
                    className={`w-10 h-10 rounded-xl text-xl transition-all ${form.emoji === e ? 'bg-green-500/20 border border-green-500/40 scale-110' : 'hover:bg-white/10'}`}>
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Category Name *</label>
                <input id="cat-name" className="input-field" placeholder="e.g. Sarees" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Description</label>
                <input id="cat-desc" className="input-field" placeholder="e.g. Traditional & Designer Sarees" value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setModal(null)} className="btn-ghost flex-1">Cancel</button>
              <button id="cat-save" onClick={handleSave} disabled={saving || !form.name.trim()}
                className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                {modal === 'add' ? 'Create' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
