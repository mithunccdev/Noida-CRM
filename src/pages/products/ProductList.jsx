import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'

const TAX_GROUPS = [
  { value: 't0', label: 't0 (0%)' },
  { value: 't5', label: 't5 (5%)' },
  { value: 't12', label: 't12 (12%)' },
  { value: 't18', label: 't18 (18%)' },
  { value: 't28', label: 't28 (28%)' },
]

const columns = [
  { key: 'productName', label: 'Product Name' },
  { key: 'modelNo', label: 'Model No' },
  { key: 'category', label: 'Category' },
  { key: 'productGroup', label: 'Product Group' },
  { key: 'hsn', label: 'HSN Code' },
  { key: 'mrp', label: 'MRP' },
  { key: 'dp', label: 'DP' },
  { key: 'ewp', label: 'EWP' },
  { key: 'warrantyMonths', label: 'Warranty (Months)' },
  { key: 'taxGroup', label: 'Tax Group' },
]

export default function ProductList() {
  const navigate = useNavigate()
  const { categories, getGroups } = useProductData()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.products.list()
      .then(setProducts)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const openEdit = (product) => {
    setEditingId(product._id)
    setEditForm({ ...product })
  }

  const handleUpdate = async () => {
    setSaving(true)
    try {
      const updated = await api.products.update(editingId, editForm)
      setProducts(p => p.map(x => x._id === editingId ? updated : x))
      setEditingId(null)
    } catch (err) {
      alert('Update failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const filtered = products.filter(p =>
    !search || Object.values(p).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Product List</h1>

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow-xl p-6 w-[620px] max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-semibold text-gray-700 mb-5">Edit Product</h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              {[['productName','Product Name'],['modelNo','Model No / SKU'],['hsn','HSN Code']].map(([key, label]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-sm text-gray-500">{label}</label>
                  <input value={editForm[key] || ''} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                    className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
                </div>
              ))}
              {[['mrp','MRP'],['dp','DP'],['ewp','EWP'],['warrantyMonths','Warranty (Months)']].map(([key, label]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-sm text-gray-500">{label}</label>
                  <input type="number" min="0" step={key === 'warrantyMonths' ? '1' : '0.01'} value={editForm[key] ?? ''} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                    className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
                </div>
              ))}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Tax Group</label>
                <SearchableSelect value={editForm.taxGroup || ''} onChange={e => setEditForm(f => ({ ...f, taxGroup: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option value="">Select Tax Group</option>
                  {TAX_GROUPS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Category</label>
                <SearchableSelect value={editForm.category || ''} onChange={e => setEditForm(f => ({ ...f, category: e.target.value, productGroup: '' }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option value="">Select</option>
                  {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Product Group</label>
                <SearchableSelect value={editForm.productGroup || ''} onChange={e => setEditForm(f => ({ ...f, productGroup: e.target.value }))}
                  disabled={!editForm.category}
                  className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${!editForm.category ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <option value="">{editForm.category ? 'Select Group' : '— Select category first —'}</option>
                  {getGroups(editForm.category).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Status</label>
                <SearchableSelect value={editForm.status || 'Active'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option>Active</option><option>Inactive</option>
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1 col-span-2">
                <label className="text-sm text-gray-500">Description</label>
                <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={2}
                  className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white resize-none" />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={handleUpdate} disabled={saving}
                className="px-6 py-2 text-white font-medium rounded text-sm disabled:opacity-50" style={{ background: '#0a2d5e' }}>
                {saving ? 'Saving...' : 'UPDATE'}
              </button>
              <button onClick={() => setEditingId(null)} className="px-5 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded shadow">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <span className="font-semibold text-gray-700 text-sm">Products : {filtered.length}</span>
          <div className="flex items-center gap-3">
            <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1 text-sm w-48" />
            <button onClick={() => navigate('/add-product')}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white rounded"
              style={{ background: '#0a2d5e' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
              Add Product
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600">#</th>
                {columns.map(c => <th key={c.key} className="text-left px-3 py-2 text-xs font-semibold text-gray-600">{c.label}</th>)}
                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600">Status</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600">Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={columns.length + 3} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={columns.length + 3} className="text-center py-8 text-gray-400">No data available</td></tr>
              ) : filtered.map((row, i) => (
                <tr key={row._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                  {columns.map(c => <td key={c.key} className="px-3 py-2 text-gray-700">{row[c.key]}</td>)}
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold text-white ${row.status === 'Active' || !row.status ? 'bg-green-600' : 'bg-red-500'}`}>
                      {row.status || 'Active'}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <button onClick={() => openEdit(row)} className="text-blue-600 hover:underline text-xs font-medium">Edit</button>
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
