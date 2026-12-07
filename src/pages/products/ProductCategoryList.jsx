import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { api } from '../../lib/api'

export default function ProductCategoryList() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [name, setName] = useState('')
  const [status, setStatus] = useState('Active')
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.productCategories.list()
      .then(setCategories)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const openAdd = () => {
    setEditingId(null)
    setName('')
    setStatus('Active')
    setShowForm(true)
  }

  const openEdit = (cat) => {
    setEditingId(cat._id)
    setName(cat.name)
    setStatus(cat.status || 'Active')
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!name.trim()) { alert('Category name is required'); return }
    setSaving(true)
    try {
      if (editingId) {
        const updated = await api.productCategories.update(editingId, { name, status })
        setCategories(c => c.map(x => x._id === editingId ? updated : x))
      } else {
        const created = await api.productCategories.create({ name, status })
        setCategories(c => [created, ...c])
      }
      setShowForm(false)
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  const filtered = categories.filter(c =>
    !search || c.name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Product Categories</h1>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow-xl p-6 w-96">
            <h2 className="text-base font-semibold text-gray-700 mb-5">
              {editingId ? 'Edit Category' : 'Add Product Category'}
            </h2>
            <div className="flex flex-col gap-4 mb-5">
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Category Name <span className="text-red-500">*</span></label>
                <input value={name} onChange={e => setName(e.target.value)} autoFocus
                  placeholder="e.g. Faucets"
                  className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Status</label>
                <SearchableSelect value={status} onChange={e => setStatus(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-sm bg-white">
                  <option>Active</option><option>Inactive</option>
                </SearchableSelect>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={handleSave} disabled={saving}
                className="px-6 py-2 text-white font-medium rounded text-sm disabled:opacity-50" style={{ background: '#0a2d5e' }}>
                {saving ? 'Saving...' : (editingId ? 'UPDATE' : 'ADD')}
              </button>
              <button onClick={() => setShowForm(false)} className="px-5 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded shadow">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <span className="font-semibold text-gray-700 text-sm">Categories : {filtered.length}</span>
          <div className="flex items-center gap-3">
            <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm w-48 focus:outline-none focus:border-blue-400" />
            <button onClick={openAdd}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white rounded"
              style={{ background: '#0a2d5e' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
              Add Category
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 w-12">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Category Name</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Created</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-10 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-10 text-gray-400">No categories found. Add one to get started.</td></tr>
              ) : filtered.map((cat, i) => (
                <tr key={cat._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3 text-gray-800 font-medium">{cat.name}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold text-white ${cat.status === 'Active' ? 'bg-green-600' : 'bg-red-500'}`}>
                      {cat.status || 'Active'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{cat.createdAt ? new Date(cat.createdAt).toLocaleDateString() : ''}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(cat)} className="text-blue-600 hover:underline text-xs font-medium">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
