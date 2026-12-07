import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { USER_TYPES } from '../../lib/permissions'
import BulkUploadUI from '../../components/BulkUploadUI'

const COLS = ['#','User Name','User ID','Mobile No','Email','User Type','Employee Id','Registration Date','Created By','Status','Actions']

export default function UsersList() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterName, setFilterName] = useState('')
  const [filterRegistered, setFilterRegistered] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const data = await api.users.list()
      setUsers(data)
    } catch (err) {
      console.error(err)
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [])

  const toggleStatus = async (row) => {
    const nextStatus = row.status === 'Active' ? 'In Active' : 'Active'
    try {
      await api.users.update(row._id, { status: nextStatus })
      setUsers(prev => prev.map(u => (u._id === row._id ? { ...u, status: nextStatus } : u)))
    } catch (err) {
      alert(err.message || 'Failed to update status')
    }
  }

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete user "${row.username}"?`)) return
    try {
      await api.users.delete(row._id)
      setUsers(prev => prev.filter(u => u._id !== row._id))
    } catch (err) {
      alert(err.message || 'Failed to delete user')
    }
  }

  const filtered = users.filter(row => {
    const nameMatch = !filterName || (row.name || '').toLowerCase().includes(filterName.toLowerCase())
    const regMatch = !filterRegistered || (row.contactNo || '').includes(filterRegistered)
    const typeMatch = !filterType || row.userType === filterType
    const statusMatch = !filterStatus || row.status === filterStatus
    const searchMatch = !search || Object.values(row).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
    return nameMatch && regMatch && typeMatch && statusMatch && searchMatch
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage)

  const formatDate = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    return `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg text-blue-800 font-semibold">Users List</h1>
        <button
          onClick={() => navigate('/add-user')}
          style={{ background: '#0a2d5e' }}
          className="px-4 py-2 text-white text-sm font-medium rounded hover:opacity-90"
        >
          + Add User
        </button>
      </div>

      <BulkUploadUI
        type="users"
        fields={[
          'userType', 'name', 'username', 'password', 'email',
          'employeeId', 'designation', 'contactNo', 'address',
          'pincode', 'city', 'district', 'state', 'landmark',
          'allocatedStates', 'status',
        ]}
        onComplete={fetchUsers}
      />

      {/* Search Panel */}
      <div className="bg-white rounded shadow p-5 mb-4">
        <h2 className="text-base font-semibold text-gray-700 mb-4">Search User</h2>
        <div className="grid grid-cols-4 gap-6 items-end mb-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">User Name</label>
            <input type="text" value={filterName} onChange={e => setFilterName(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Registered Number</label>
            <input type="text" value={filterRegistered} onChange={e => setFilterRegistered(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">User Type</label>
            <SearchableSelect value={filterType} onChange={e => setFilterType(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {USER_TYPES.map(t => <option key={t}>{t}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">User Status</label>
            <SearchableSelect value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              <option>Active</option>
              <option>In Active</option>
            </SearchableSelect>
          </div>
        </div>
        <button onClick={() => { setPage(1); fetchUsers() }}
          className="px-8 py-2 text-white font-medium rounded text-sm"
          style={{ background: '#0a2d5e' }}>
          Search
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-700">Users : {filtered.length}</span>
          </div>
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white rounded bg-green-600 hover:bg-green-700">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
            Export XLS
          </button>
        </div>

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            Show
            <SearchableSelect value={rowsPerPage} onChange={e => { setRowsPerPage(Number(e.target.value)); setPage(1) }}
              className="border border-gray-300 rounded px-2 py-1 text-sm">
              {[10, 20, 50, 100].map(n => <option key={n}>{n}</option>)}
            </SearchableSelect>
            Rows
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Search:</label>
            <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="border border-gray-300 rounded px-3 py-1 text-sm w-48" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="text-sm w-full" style={{ minWidth: '1200px' }}>
            <thead>
              <tr className="border-b border-gray-200">
                {COLS.map(col => (
                  <th key={col} className="text-left py-2 px-3 text-gray-600 font-semibold text-xs whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={COLS.length} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={COLS.length} className="text-center py-8 text-gray-400">No data available</td></tr>
              ) : paginated.map((row, i) => (
                <tr key={row._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-500">{(page - 1) * rowsPerPage + i + 1}</td>
                  <td className="py-2 px-3 text-gray-700">{row.name}</td>
                  <td className="py-2 px-3 text-gray-700">{row.username}</td>
                  <td className="py-2 px-3 text-gray-700">{row.contactNo}</td>
                  <td className="py-2 px-3 text-gray-700">{row.email}</td>
                  <td className="py-2 px-3 text-gray-700">{row.userType}</td>
                  <td className="py-2 px-3 text-gray-700">{row.employeeId}</td>
                  <td className="py-2 px-3 text-gray-700 text-xs whitespace-nowrap">{formatDate(row.createdAt)}</td>
                  <td className="py-2 px-3 text-gray-700">{row.createdBy || 'Admin'}</td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() => toggleStatus(row)}
                      title="Click to toggle status"
                      className={`px-2 py-0.5 rounded text-xs font-semibold text-white ${row.status === 'Active' ? 'bg-green-600' : 'bg-red-500'}`}
                    >
                      {row.status || 'Active'}
                    </button>
                  </td>
                  <td className="py-2 px-3 flex items-center gap-3">
                    <button onClick={() => navigate(`/add-user?edit=${row._id}`)}
                      className="text-blue-600 hover:underline text-xs font-medium">Edit</button>
                    <button onClick={() => handleDelete(row)}
                      className="text-red-600 hover:underline text-xs font-medium">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
          <div>Showing {filtered.length === 0 ? 0 : (page - 1) * rowsPerPage + 1} to {Math.min(page * rowsPerPage, filtered.length)} of {filtered.length} entries</div>
          <div className="flex gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-40 hover:bg-gray-100">Previous</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)}
                className={`px-3 py-1 border rounded ${page === p ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 hover:bg-gray-100'}`}>{p}</button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-40 hover:bg-gray-100">Next</button>
          </div>
        </div>
      </div>
    </div>
  )
}
