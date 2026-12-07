import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { api } from '../../lib/api'

export default function ProductGroupList() {
  const [groups, setGroups] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', category: '', status: 'Active' })
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')

  useEffect(() => {
    Promise.all([api.productGroups.list(), api.productCategories.list()])
      .then(([g, c]) => { setGroups(g); setCategories(c.filter(c => c.status === 'Active')) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const openAdd = () => {
    setEditingId(null)
    setForm({ name: '', category: '', status: 'Active' })
    setShowForm(true)
  }

  const openEdit = (grp) => {
    setEditingId(grp._id)
    setForm({ name: grp.name, category: grp.category, status: grp.status || 'Active' })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { alert('Group name is required'); return }
    if (!form.category) { alert('Please select a category'); return }
    setSaving(true)
    try {
      if (editingId) {
        const updated = await api.productGroups.update(editingId, form)
        setGroups(g => g.map(x => x._id === editingId ? updated : x))
      } else {
        const created = await api.productGroups.create(form)
        setGroups(g => [created, ...g])
      }
      setShowForm(false)
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  const filtered = groups.filter(g => {
    const matchCat = !filterCategory || g.category === filterCategory
    const matchSearch = !search || g.name?.toLowerCase().includes(search.toLowerCase()) || g.category?.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Product Groups</h1>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow-xl p-6 w-96">
            <h2 className="text-base font-semibold text-gray-700 mb-5">
              {editingId ? 'Edit Product Group' : 'Add Product Group'}
            </h2>
            <div className="flex flex-col gap-4 mb-5">
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Product Category <span className="text-red-500">*</span></label>
                <SearchableSelect value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="border border-gray-300 rounded px-3 py-2 text-sm bg-white">
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                </SearchableSelect>
                {categories.length === 0 && (
                  <p className="text-xs text-orange-500 mt-1">⚠ No categories yet. Add categories first.</p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Group Name <span className="text-red-500">*</span></label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus
                  placeholder="e.g. Wall Mounted"
                  className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Status</label>
                <SearchableSelect value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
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
          <span className="font-semibold text-gray-700 text-sm">Groups : {filtered.length}</span>
          <div className="flex items-center gap-3">
            <SearchableSelect value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm bg-white w-44">
              <option value="">All Categories</option>
              {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
            </SearchableSelect>
            <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm w-40 focus:outline-none focus:border-blue-400" />
            <button onClick={openAdd}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white rounded"
              style={{ background: '#0a2d5e' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
              Add Group
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 w-12">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Category</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Group Name</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Created</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-10 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-gray-400">No groups found. Add product categories first, then add groups.</td></tr>
              ) : filtered.map((grp, i) => (
                <tr key={grp._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium border border-blue-200">{grp.category}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-800 font-medium">{grp.name}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold text-white ${grp.status === 'Active' ? 'bg-green-600' : 'bg-red-500'}`}>
                      {grp.status || 'Active'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{grp.createdAt ? new Date(grp.createdAt).toLocaleDateString() : ''}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(grp)} className="text-blue-600 hover:underline text-xs font-medium">Edit</button>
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
