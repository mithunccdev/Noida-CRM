import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { api } from '../../lib/api'

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1',
  'Uttarakhand','West Bengal','Arunachal Pradesh','Meghalaya','Nagaland',
  'Rest of Maharashtra','Uttar Pradesh West','Uttar Pradesh East 2','Nepal',
  'Manipur','Mizoram','Pondicherry','Sikkim','Tripura','Daman and Diu','Dadra and Nagar Hav','Vidarbha']

export default function AssignedStateList() {
  const [allData, setAllData] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ state: '', technician: [], coordinator: [] })
  const [saving, setSaving] = useState(false)
  const [searchState, setSearchState] = useState('')
  const [searchZone, setSearchZone] = useState('')
  const [searchBranch, setSearchBranch] = useState('')
  const [tableSearch, setTableSearch] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  
  const [users, setUsers] = useState([])
  const [techSearch, setTechSearch] = useState('')
  const [coordSearch, setCoordSearch] = useState('')

  useEffect(() => {
    Promise.all([
      api.stateMapping.list(),
      api.users.list()
    ]).then(([mappings, usersList]) => {
      setAllData(mappings)
      setUsers(usersList)
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const technicians = users.filter(u => u.userType === 'Technician' && u.name.toLowerCase().includes(techSearch.toLowerCase()))
  const coordinators = users.filter(u => u.userType === 'Coordinator' && u.name.toLowerCase().includes(coordSearch.toLowerCase()))

  const openEdit = (row) => { 
    setEditingId(row._id); 
    setEditForm({ 
      ...row, 
      technician: Array.isArray(row.technician) ? row.technician : (row.technician ? [row.technician] : []),
      coordinator: Array.isArray(row.coordinator) ? row.coordinator : (row.coordinator ? [row.coordinator] : [])
    }) 
  }

  const toggleEditItem = (k, val) => {
    setEditForm(f => {
      const list = f[k] || []
      const newList = list.includes(val) ? list.filter(v => v !== val) : [...list, val]
      return { ...f, [k]: newList }
    })
  }

  const handleUpdate = async () => {
    if (!editForm.state || editForm.technician.length === 0 || editForm.coordinator.length === 0) {
      alert('Please select state and at least one technician and one coordinator'); return
    }
    setSaving(true)
    try {
      const updated = await api.stateMapping.update(editingId, editForm)
      setAllData(d => d.map(x => x._id === editingId ? updated : x))
      setEditingId(null)
    } catch (err) {
      alert('Update failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const filteredData = allData.filter(r => {
    const matchZone = !searchZone || r.zoneName === searchZone
    const matchBranch = !searchBranch || r.branchName === searchBranch
    const matchState = !searchState || r.state === searchState
    const matchSearch = !tableSearch || Object.values(r).some(v => String(v).toLowerCase().includes(tableSearch.toLowerCase()))
    return matchZone && matchBranch && matchState && matchSearch
  })

  const uniqueZones = [...new Set(allData.map(r => r.zoneName).filter(Boolean))].sort()
  const uniqueBranches = [...new Set(allData.filter(r => !searchZone || r.zoneName === searchZone).map(r => r.branchName).filter(Boolean))].sort()

  const handleSearch = () => setCurrentPage(1)

  const totalPages = Math.ceil(filteredData.length / pageSize) || 1
  const displayData = filteredData
  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const EditIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-white">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
    </svg>
  )

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">All State</h1>

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-[700px] max-h-[95vh] overflow-y-auto">
            <h2 className="text-base font-semibold text-gray-700 mb-5 pb-2 border-b">Edit State Mapping</h2>
            <div className="flex flex-col gap-6 mb-6">
              <div className="flex flex-col gap-1 w-1/3">
                <label className="text-sm font-medium text-gray-500">State</label>
                <SearchableSelect value={editForm.state || ''} onChange={e => setEditForm(f => ({ ...f, state: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white outline-none focus:border-blue-500">
                  <option value="">Select</option>
                  {STATES.map(s => <option key={s}>{s}</option>)}
                </SearchableSelect>
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-500">Technicians</label>
                    <input type="text" placeholder="Search tech..." value={techSearch} onChange={e => setTechSearch(e.target.value)}
                      className="px-2 py-1 text-xs border border-gray-200 rounded outline-none focus:border-blue-400 w-32" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 p-3 border rounded bg-gray-50 max-h-60 overflow-y-auto">
                    {technicians.length === 0 ? <p className="text-xs text-gray-400 col-span-2">No technicians found</p> :
                      technicians.map(u => (
                      <label key={u._id} className={`flex items-center gap-2 p-1.5 rounded cursor-pointer transition-all ${editForm.technician.includes(u.name) ? 'bg-blue-50 border-blue-200' : 'hover:bg-white'}`}>
                        <input type="checkbox" checked={editForm.technician.includes(u.name)} onChange={() => toggleEditItem('technician', u.name)} className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500" />
                        <span className="text-[11px] text-gray-600">{u.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-500">Coordinators</label>
                    <input type="text" placeholder="Search coord..." value={coordSearch} onChange={e => setCoordSearch(e.target.value)}
                      className="px-2 py-1 text-xs border border-gray-200 rounded outline-none focus:border-green-400 w-32" />
                  </div>
                  <div className="grid grid-cols-1 gap-2 p-3 border rounded bg-gray-50 max-h-60 overflow-y-auto">
                    {coordinators.length === 0 ? <p className="text-xs text-gray-400">No coordinators found</p> :
                      coordinators.map(u => (
                      <label key={u._id} className={`flex items-center gap-2 p-1.5 rounded cursor-pointer transition-all ${editForm.coordinator.includes(u.name) ? 'bg-green-50 border-green-200' : 'hover:bg-white'}`}>
                        <input type="checkbox" checked={editForm.coordinator.includes(u.name)} onChange={() => toggleEditItem('coordinator', u.name)} className="w-4 h-4 rounded text-green-600 focus:ring-green-500" />
                        <span className="text-[11px] text-gray-600">{u.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-4 border-t">
              <button onClick={handleUpdate} disabled={saving}
                className="px-6 py-2 text-white font-medium rounded text-sm disabled:opacity-50 transition-all hover:bg-blue-900" style={{ background: '#0a2d5e' }}>
                {saving ? 'Saving...' : 'UPDATE MAPPING'}
              </button>
              <button onClick={() => setEditingId(null)} className="px-5 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Search Card */}
      <div className="bg-white rounded shadow p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-200">Assigned State List</h2>
        <div className="flex flex-wrap items-end gap-4 mb-2">
          <div className="flex flex-col gap-1 w-48">
            <label className="text-xs text-gray-500">Zone</label>
            <SearchableSelect value={searchZone} onChange={e => { setSearchZone(e.target.value); setSearchBranch(''); setCurrentPage(1) }}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">All Zones</option>
              {uniqueZones.map(z => <option key={z}>{z}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1 w-48">
            <label className="text-xs text-gray-500">Branch</label>
            <SearchableSelect value={searchBranch} onChange={e => { setSearchBranch(e.target.value); setCurrentPage(1) }}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">All Branches</option>
              {uniqueBranches.map(b => <option key={b}>{b}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1 w-52">
            <label className="text-xs text-gray-500">State</label>
            <SearchableSelect value={searchState} onChange={e => { setSearchState(e.target.value); setCurrentPage(1) }}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">All States</option>
              {STATES.map(s => <option key={s}>{s}</option>)}
            </SearchableSelect>
          </div>
          <button onClick={handleSearch}
            className="px-5 py-2 text-white font-medium rounded text-sm"
            style={{ background: '#0a2d5e' }}>
            Search
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded shadow">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700">State : {filteredData.length}</h2>
        </div>

        {/* Table Controls */}
        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            Show
            <SearchableSelect value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1) }}
              className="border border-gray-300 rounded px-1 py-0.5 text-sm bg-white">
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </SearchableSelect>
            Rows
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            Search:
            <input type="text" value={tableSearch} onChange={e => setTableSearch(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-sm bg-white focus:outline-none focus:border-blue-500 w-40" />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-b border-gray-200 bg-gray-50">
                <th className="text-left px-3 py-2 font-semibold text-gray-600 text-xs w-12">#</th>
                <th className="text-left px-3 py-2 font-semibold text-gray-600 text-xs">Zone</th>
                <th className="text-left px-3 py-2 font-semibold text-gray-600 text-xs">Branch</th>
                <th className="text-left px-3 py-2 font-semibold text-gray-600 text-xs w-40">State</th>
                <th className="text-left px-3 py-2 font-semibold text-gray-600 text-xs">Coordinator</th>
                <th className="text-left px-3 py-2 font-semibold text-gray-600 text-xs">Technician</th>
                <th className="text-left px-3 py-2 font-semibold text-gray-600 text-xs w-16">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-6 text-gray-400">Loading...</td></tr>
              ) : paginatedData.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-6 text-gray-400">No records found</td></tr>
              ) : (
                paginatedData.map((row, idx) => (
                  <tr key={row._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-700">{(currentPage - 1) * pageSize + idx + 1}</td>
                    <td className="px-3 py-2 text-gray-700 text-xs font-medium">{row.zoneName || '—'}</td>
                    <td className="px-3 py-2 text-gray-700 text-xs font-medium">{row.branchName || '—'}</td>
                    <td className="px-3 py-2 text-gray-700 font-medium">{row.state}</td>
                    <td className="px-3 py-2 text-gray-700 text-xs">{Array.isArray(row.coordinator) ? row.coordinator.join(', ') : row.coordinator}</td>
                    <td className="px-3 py-2 text-gray-700 text-xs">{Array.isArray(row.technician) ? row.technician.join(', ') : row.technician}</td>
                    <td className="px-3 py-2">
                      <button onClick={() => openEdit(row)} className="p-1.5 rounded" style={{ background: '#0a8967' }}>
                        <EditIcon />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 text-sm text-gray-600">
          <span>Showing {displayData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, displayData.length)} of {displayData.length} entries</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              className="px-2 py-1 border border-gray-300 rounded text-xs disabled:opacity-40 hover:bg-gray-100">◄</button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button key={i + 1} onClick={() => setCurrentPage(i + 1)}
                className={`px-2.5 py-1 border rounded text-xs ${currentPage === i + 1 ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 hover:bg-gray-100'}`}>
                {i + 1}
              </button>
            ))}
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || totalPages === 0}
              className="px-2 py-1 border border-gray-300 rounded text-xs disabled:opacity-40 hover:bg-gray-100">Next</button>
          </div>
        </div>
      </div>
    </div>
  )
}
