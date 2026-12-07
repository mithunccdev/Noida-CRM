import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

const columns = [
  { key: 'shopName', label: 'Shop Name' },
  { key: 'ownerName', label: 'Owner Name' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'zone', label: 'Zone' },
]

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1','Uttarakhand','West Bengal','Uttar Pradesh West','Uttar Pradesh East 2']

export default function DealerShopList() {
  const navigate = useNavigate()
  const [dealers, setDealers] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [landmarkOptions, setLandmarkOptions] = useState([])

  useEffect(() => {
    if (editForm.pin && editForm.pin.length === 6) {
      api.pincode.getDetails(editForm.pin).then(res => {
        setEditForm(f => ({
          ...f,
          city: res.city || '',
          district: res.district || '',
          state: res.state || ''
        }))
        setLandmarkOptions(res.landmarks || [])
      }).catch(err => {
        console.error(err)
        setLandmarkOptions([])
      })
    } else {
      setLandmarkOptions([])
    }
  }, [editForm.pin])

  useEffect(() => {
    api.dealers.list()
      .then(setDealers)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const openEdit = (dealer) => {
    setEditingId(dealer._id)
    setEditForm({ ...dealer })
  }

  const handleUpdate = async () => {
    setSaving(true)
    try {
      const updated = await api.dealers.update(editingId, editForm)
      setDealers(d => d.map(x => x._id === editingId ? updated : x))
      setEditingId(null)
    } catch (err) {
      alert('Update failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const filtered = dealers.filter(d =>
    !search || Object.values(d).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Dealer Shop List</h1>

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow-xl p-6 w-[600px] max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-semibold text-gray-700 mb-5">Edit Dealer Shop</h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              {[['shopName','Shop Name'],['ownerName','Owner Name'],['mobile','Mobile'],['email','Email'],['address','Address'],['pin','PIN Code'],['city','City'],['district','District']].map(([key, label]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-sm text-gray-500">{label}</label>
                  <input value={editForm[key] || ''} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                    className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
                </div>
              ))}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">State</label>
                <SearchableSelect value={editForm.state || ''} onChange={e => setEditForm(f => ({ ...f, state: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option value="">Select</option>
                  {STATES.map(s => <option key={s}>{s}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Landmark</label>
                {landmarkOptions.length > 0 ? (
                  <SearchableSelect value={editForm.landmark || ''} onChange={e => setEditForm(f => ({ ...f, landmark: e.target.value }))}
                    className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                    <option value="">Select</option>
                    {landmarkOptions.map(l => <option key={l} value={l}>{l}</option>)}
                  </SearchableSelect>
                ) : (
                  <input value={editForm.landmark || ''} onChange={e => setEditForm(f => ({ ...f, landmark: e.target.value }))}
                    className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
                )}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Zone</label>
                <SearchableSelect value={editForm.zone || ''} onChange={e => setEditForm(f => ({ ...f, zone: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option value="">Select</option>
                  {['North','South','East','West','Central'].map(o => <option key={o}>{o}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Status</label>
                <SearchableSelect value={editForm.status || 'Active'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option>Active</option><option>Inactive</option>
                </SearchableSelect>
              </div>
            </div>
            <div className="flex gap-3 mt-2">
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
          <span className="font-semibold text-gray-700 text-sm">Dealer Shops : {filtered.length}</span>
          <div className="flex items-center gap-3">
            <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1 text-sm w-48" />
            <button onClick={() => navigate('/add-dealer-shop')}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white rounded"
              style={{ background: '#0a2d5e' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
              Add Dealer Shop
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
