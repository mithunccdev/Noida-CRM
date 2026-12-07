import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

const cols = [
  { key: 'dealerShop', label: 'Dealer Shop' },
  { key: 'customerName', label: 'Customer' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'address', label: 'Address' },
]

export default function AllQuotationList() {
  const navigate = useNavigate()
  const [quotations, setQuotations] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.quotations.list()
      .then(setQuotations)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const openEdit = (q) => { setEditingId(q._id); setEditForm({ ...q }) }

  const handleUpdate = async () => {
    setSaving(true)
    try {
      const updated = await api.quotations.update(editingId, editForm)
      setQuotations(q => q.map(x => x._id === editingId ? updated : x))
      setEditingId(null)
    } catch (err) {
      alert('Update failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const filtered = quotations.filter(q =>
    !search || Object.values(q).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">All Quotation List</h1>

      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow-xl p-6 w-[450px]">
            <h2 className="text-base font-semibold text-gray-700 mb-5">Edit Quotation</h2>
            <div className="flex flex-col gap-4 mb-4">
              {[['customerName','Customer Name'],['mobile','Mobile'],['address','Address'],['remarks','Remarks']].map(([key, label]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-sm text-gray-500">{label}</label>
                  <input value={editForm[key] || ''} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                    className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
                </div>
              ))}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Status</label>
                <SearchableSelect value={editForm.status || 'Draft'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  {['Draft','Sent','Approved','Rejected'].map(s => <option key={s}>{s}</option>)}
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

      <div className="bg-white rounded shadow">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <span className="font-semibold text-gray-700 text-sm">Quotations : {filtered.length}</span>
          <div className="flex items-center gap-3">
            <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1 text-sm w-48" />
            <button onClick={() => navigate('/new-quotation')}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white rounded"
              style={{ background: '#0a2d5e' }}>+ New Quotation</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600">#</th>
                {cols.map(c => <th key={c.key} className="text-left px-3 py-2 text-xs font-semibold text-gray-600">{c.label}</th>)}
                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600">Status</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600">Date</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600">Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={cols.length + 4} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={cols.length + 4} className="text-center py-8 text-gray-400">No data available</td></tr>
              ) : filtered.map((row, i) => (
                <tr key={row._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                  {cols.map(c => <td key={c.key} className="px-3 py-2 text-gray-700">{row[c.key]}</td>)}
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold text-white ${{ Draft: 'bg-gray-500', Sent: 'bg-blue-500', Approved: 'bg-green-600', Rejected: 'bg-red-500' }[row.status] || 'bg-gray-400'}`}>
                      {row.status || 'Draft'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-500 text-xs">{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : ''}</td>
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
