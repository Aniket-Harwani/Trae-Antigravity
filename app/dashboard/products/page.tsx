'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Trash2, Pencil, Upload, X, Search, Filter } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

interface Product {
  id: string; title: string; description: string | null; price: number; currency: string
  imageUrl: string; availability: string; categoryId: string
  category: { name: string; emoji: string }
}
interface Category { id: string; name: string; emoji: string }

function ProductsContent() {
  const searchParams = useSearchParams()
  const filterCatId = searchParams.get('categoryId') ?? ''

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'add' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Product | null>(null)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState(filterCatId)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    title: '', description: '', price: '', categoryId: '', imageUrl: '', availability: 'in stock'
  })

  const load = useCallback(async () => {
    setLoading(true)
    const [pr, cr] = await Promise.all([
      fetch(`/api/products${catFilter ? `?categoryId=${catFilter}` : ''}`).then(r => r.json()),
      fetch('/api/categories').then(r => r.json()),
    ])
    setProducts(Array.isArray(pr) ? pr : [])
    setCategories(Array.isArray(cr) ? cr : [])
    setLoading(false)
  }, [catFilter])

  useEffect(() => { load() }, [load])

  const resetForm = () => {
    setForm({ title: '', description: '', price: '', categoryId: categories[0]?.id ?? '', imageUrl: '', availability: 'in stock' })
    setImagePreview(null)
    setEditing(null)
  }

  const openAdd = () => { resetForm(); setModal('add') }
  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({ title: p.title, description: p.description ?? '', price: String(p.price), categoryId: p.categoryId, imageUrl: p.imageUrl, availability: p.availability })
    setImagePreview(p.imageUrl)
    setModal('edit')
  }

  const handleFileUpload = async (file: File) => {
    setUploading(true)
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    setUploading(false)
    if (data.url) { setForm(f => ({ ...f, imageUrl: data.url })); setImagePreview(data.url) }
    else alert('Upload failed: ' + (data.error ?? 'Unknown error'))
  }

  const handleSave = async () => {
    if (!form.title || !form.price || !form.imageUrl || !form.categoryId) {
      alert('Please fill all required fields and add an image'); return
    }
    setSaving(true)
    const method = modal === 'add' ? 'POST' : 'PATCH'
    const body = modal === 'edit' ? { id: editing!.id, ...form } : form
    await fetch('/api/products', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    setSaving(false); setModal(null); load()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this product?')) return
    await fetch(`/api/products?id=${id}`, { method: 'DELETE' }); load()
  }

  const filtered = products.filter(p =>
    (!search || p.title.toLowerCase().includes(search.toLowerCase())) &&
    (!catFilter || p.categoryId === catFilter)
  )

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-gray-400 text-sm mt-1">{products.length} items across {categories.length} categories</p>
        </div>
        <button id="add-product-btn" onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm self-start">
          <Plus size={18} /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input className="input-field pl-9" placeholder="Search products..." value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="relative">
          <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <select className="input-field pl-9 pr-4 min-w-[180px] bg-transparent" value={catFilter}
            onChange={e => setCatFilter(e.target.value)}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
          </select>
        </div>
      </div>

      {/* Product grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="glass rounded-2xl aspect-[3/4] animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-2xl p-16 text-center">
          <p className="text-5xl mb-4">👗</p>
          <p className="text-white font-semibold mb-2">No products yet</p>
          <p className="text-gray-400 text-sm mb-6">Add your first product to start showing it on WhatsApp</p>
          <button onClick={openAdd} className="btn-primary text-sm">+ Add Product</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map(p => (
            <div key={p.id} className="glass rounded-2xl overflow-hidden group hover:border-green-500/20 transition-all duration-200">
              <div className="relative aspect-square bg-gray-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">👗</text></svg>' }} />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <button onClick={() => openEdit(p)} className="p-2 bg-white/10 hover:bg-white/20 rounded-xl backdrop-blur transition-colors">
                    <Pencil size={16} />
                  </button>
                  <button onClick={() => handleDelete(p.id)} className="p-2 bg-red-500/20 hover:bg-red-500/40 rounded-xl backdrop-blur transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="absolute top-2 left-2">
                  <span className={p.availability === 'in stock' ? 'badge-green' : 'badge-red'}>
                    {p.availability === 'in stock' ? 'In Stock' : 'Out'}
                  </span>
                </div>
              </div>
              <div className="p-3">
                <p className="font-medium text-sm text-white truncate">{p.title}</p>
                <p className="text-xs text-gray-500">{p.category.emoji} {p.category.name}</p>
                <p className="text-green-400 font-semibold text-sm mt-1">₹{p.price.toLocaleString('en-IN')}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="glass rounded-2xl w-full max-w-lg animate-fadeIn max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-lg font-bold">{modal === 'add' ? 'Add Product' : 'Edit Product'}</h2>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-white"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Image upload */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Product Image *</label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="relative border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 overflow-hidden"
                  style={{ borderColor: imagePreview ? 'rgba(37,211,102,0.3)' : 'rgba(255,255,255,0.1)' }}
                  onDragOver={e => { e.preventDefault() }}
                  onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFileUpload(f) }}>
                  {imagePreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover" />
                  ) : (
                    <div className="h-48 flex flex-col items-center justify-center gap-2 text-gray-500">
                      <Upload size={32} />
                      <p className="text-sm">Click or drag to upload image</p>
                      <p className="text-xs">JPEG, PNG, WebP — max 5MB</p>
                    </div>
                  )}
                  {uploading && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <span className="w-8 h-8 border-2 border-green-400/30 border-t-green-400 rounded-full animate-spin" />
                    </div>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(f) }} />
                <p className="text-xs text-gray-600 mt-1">Or paste a URL below</p>
                <input id="prod-imageurl" className="input-field mt-1 text-xs" placeholder="https://..." value={form.imageUrl}
                  onChange={e => { setForm({ ...form, imageUrl: e.target.value }); setImagePreview(e.target.value) }} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Title *</label>
                <input id="prod-title" className="input-field" placeholder="e.g. Banarasi Silk Saree" value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Price (₹) *</label>
                  <input id="prod-price" type="number" min="0" className="input-field" placeholder="4500" value={form.price}
                    onChange={e => setForm({ ...form, price: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Category *</label>
                  <select id="prod-category" className="input-field bg-transparent" value={form.categoryId}
                    onChange={e => setForm({ ...form, categoryId: e.target.value })}>
                    <option value="">Select...</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Description</label>
                <textarea id="prod-desc" className="input-field resize-none" rows={2} placeholder="Describe the product..."
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Availability</label>
                <select id="prod-avail" className="input-field bg-transparent" value={form.availability}
                  onChange={e => setForm({ ...form, availability: e.target.value })}>
                  <option value="in stock">In Stock</option>
                  <option value="out of stock">Out of Stock</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-white/5">
              <button onClick={() => setModal(null)} className="btn-ghost flex-1">Cancel</button>
              <button id="prod-save" onClick={handleSave} disabled={saving || uploading}
                className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                {modal === 'add' ? 'Add Product' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProductsPage() {
  return <Suspense><ProductsContent /></Suspense>
}
