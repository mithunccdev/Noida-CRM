import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'

const SDR_TYPES = ['Symptom','Defect','Repair']

export default function AllSDR() {
  const { categories } = useProductData()
  const [sdrs, setSdrs] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [searchSdrType, setSearchSdrType] = useState('')
  const [searchSdrValue, setSearchSdrValue] = useState('')
  const [searchStatus, setSearchStatus] = useState('')
  const [tableSearch, setTableSearch] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    api.sdr.list()
      .then(setSdrs)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const openEdit = (sdr) => {
    setEditingId(sdr._id)
    setEditForm({ ...sdr })
  }

  const handleUpdate = async () => {
    setSaving(true)
    try {
      const updated = await api.sdr.update(editingId, editForm)
      setSdrs(s => s.map(x => x._id === editingId ? updated : x))
      setEditingId(null)
    } catch (err) {
      alert('Update failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const filtered = sdrs.filter(r => {
    const matchType = !searchSdrType || r.sdrType?.toLowerCase().includes(searchSdrType.toLowerCase())
    const matchValue = !searchSdrValue || r.sdrValue?.toLowerCase().includes(searchSdrValue.toLowerCase())
    const matchStatus = !searchStatus || r.status === searchStatus
    const matchSearch = !tableSearch || Object.values(r).some(v => String(v).toLowerCase().includes(tableSearch.toLowerCase()))
    return matchType && matchValue && matchStatus && matchSearch
  })

  const totalPages = Math.ceil(filtered.length / pageSize) || 1
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const fmtDate = iso => iso ? new Date(iso).toLocaleString() : ''

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4 italic">All SDRs</h1>

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow-xl p-6 w-[500px]">
            <h2 className="text-base font-semibold text-gray-700 mb-5">Edit SDR</h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Product Category</label>
                <SearchableSelect value={editForm.productCategory || ''} onChange={e => setEditForm(f => ({ ...f, productCategory: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option value="">Select</option>
                  {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">SDR Type</label>
                <SearchableSelect value={editForm.sdrType || ''} onChange={e => setEditForm(f => ({ ...f, sdrType: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option value="">Select</option>
                  {SDR_TYPES.map(t => <option key={t}>{t}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">{editForm.sdrType ? `${editForm.sdrType} Code` : 'SDR Code'}</label>
                <input value={editForm.sdrCode || ''} onChange={e => setEditForm(f => ({ ...f, sdrCode: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">{editForm.sdrType ? `${editForm.sdrType} Value` : 'SDR Value'}</label>
                <input value={editForm.sdrValue || ''} onChange={e => setEditForm(f => ({ ...f, sdrValue: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Status</label>
                <SearchableSelect value={editForm.status || 'Active'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option>Active</option><option>Inactive</option>
                </SearchableSelect>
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

      {/* Search */}
      <div className="bg-white rounded shadow p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-200">Search SDR</h2>
        <div className="grid grid-cols-4 gap-6 mb-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">SDR Type</label>
            <input value={searchSdrType} onChange={e => setSearchSdrType(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">SDR Value</label>
            <input value={searchSdrValue} onChange={e => setSearchSdrValue(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Status</label>
            <SearchableSelect value={searchStatus} onChange={e => setSearchStatus(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">All</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
            </SearchableSelect>
          </div>
        </div>
        <button onClick={() => setCurrentPage(1)}
          className="px-5 py-1.5 text-white font-medium rounded text-sm" style={{ background: '#0a2d5e' }}>Search</button>
      </div>

      {/* Table */}
      <div className="bg-white rounded shadow">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700">SDR Count : {filtered.length}</h2>
        </div>
        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            Show
            <SearchableSelect value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1) }}
              className="border border-gray-300 rounded px-1 py-0.5 text-sm bg-white">
              {[10,25,50,100].map(n => <option key={n}>{n}</option>)}
            </SearchableSelect>
            Rows
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            Search:
            <input value={tableSearch} onChange={e => setTableSearch(e.target.value)} placeholder="SDR Value"
              className="border border-gray-300 rounded px-2 py-1 text-sm bg-white focus:outline-none focus:border-blue-500 w-40" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-b border-gray-200 bg-gray-50">
                {['#','Product Category','SDR Type','SDR Code','SDR Value','Status','Created Date','Updated Date','Edit'].map(h => (
                  <th key={h} className="text-left px-3 py-2 font-semibold text-gray-600 text-xs whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center py-6 text-gray-400">Loading...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-6 text-gray-400">No records found</td></tr>
              ) : paginated.map((row, idx) => (
                <tr key={row._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2 text-gray-700">{(currentPage - 1) * pageSize + idx + 1}</td>
                  <td className="px-3 py-2 text-gray-700">{row.productCategory}</td>
                  <td className="px-3 py-2 text-gray-700">{row.sdrType}</td>
                  <td className="px-3 py-2 text-blue-700 font-medium whitespace-nowrap">{row.sdrCode || '-'}</td>
                  <td className="px-3 py-2 text-gray-700">{row.sdrValue}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold text-white ${row.status === 'Active' ? 'bg-green-600' : 'bg-red-500'}`}>{row.status || 'Active'}</span>
                  </td>
                  <td className="px-3 py-2 text-gray-700 whitespace-nowrap text-xs">{fmtDate(row.createdAt)}</td>
                  <td className="px-3 py-2 text-gray-700 whitespace-nowrap text-xs">{fmtDate(row.updatedAt)}</td>
                  <td className="px-3 py-2">
                    <button onClick={() => openEdit(row)} className="text-blue-600 hover:underline text-xs font-medium">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-5 py-3 text-sm text-gray-600">
          <span>Showing {filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} entries</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              className="px-2 py-1 border border-gray-300 rounded text-xs disabled:opacity-40 hover:bg-gray-100">◄</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setCurrentPage(p)}
                className={`px-2.5 py-1 border rounded text-xs ${currentPage === p ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 hover:bg-gray-100'}`}>{p}</button>
            ))}
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}
              className="px-2 py-1 border border-gray-300 rounded text-xs disabled:opacity-40 hover:bg-gray-100">►</button>
          </div>
        </div>
      </div>
    </div>
  )
}
