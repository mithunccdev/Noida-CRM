import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

const STATUS_OPTIONS = ['Not assigned', 'Open', 'Open(Spare Parts)', 'Open(Replacement)', 'Closed', 'Cancelled']

const STATUS_COLORS = {
  'Not assigned': '#E53935', // Red
  'Open': '#00897B',
  'Open(Spare Parts)': '#7B1FA2',
  'Open(Replacement)': '#1565C0',
  'Closed': '#2E7D32',
  'Cancelled': '#757575',
  'Active': '#00897B',
}

export default function AllComplaints() {
  const navigate = useNavigate()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [filterComplaintNo, setFilterComplaintNo] = useState('')
  const [filterRegisteredNo, setFilterRegisteredNo] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')
  const [filterZone, setFilterZone] = useState('')
  const [filterBranch, setFilterBranch] = useState('')
  const [filterState, setFilterState] = useState('')
  const [filterCoordinator, setFilterCoordinator] = useState('')
  const [filterTechnician, setFilterTechnician] = useState('')

  const fetchComplaints = async () => {
    setLoading(true)
    try {
      const data = await api.complaints.list()
      setComplaints(data.map(c => ({
        ...c,
        id: c._id,
        complaintNo: c.complaintNo || `CMP-${c._id.slice(-6).toUpperCase()}`,
        customerName: c.name,
        registeredNo: c.registeredNumber,
        activeStatus: 'Active',
        product: `${c.productCategory} - ${c.productGroup}`,
        complaintDate: new Date(c.createdAt).toLocaleString(),
        assignedDetails: c.technicianName
          ? (c.serviceCenterName ? `${c.serviceCenterName} → ${c.technicianName}` : c.technicianName)
          : (c.serviceCenterName ? `${c.serviceCenterName} (Service Center)` : 'Not Assigned'),
      })))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchComplaints() }, [])

  const zoneOptions = [...new Set(complaints.map(c => c.zoneName).filter(Boolean))].sort()
  const branchOptions = [...new Set(
    complaints.filter(c => !filterZone || c.zoneName === filterZone).map(c => c.branchName).filter(Boolean)
  )].sort()
  const stateOptions = [...new Set(
    complaints.filter(c => (!filterZone || c.zoneName === filterZone) && (!filterBranch || c.branchName === filterBranch)).map(c => c.state).filter(Boolean)
  )].sort()
  const coordOptions = [...new Set(
    complaints.flatMap(c => c.mappedCoordinators || []).filter(Boolean)
  )].sort()
  const techOptions = [...new Set(
    complaints.map(c => c.technicianName).filter(Boolean)
  )].sort()

  const filtered = complaints.filter(row => {
    const matchSearch = !search || Object.values(row).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
    const matchCNo = !filterComplaintNo || (row.complaintNo || '').toLowerCase().includes(filterComplaintNo.toLowerCase())
    const matchRNo = !filterRegisteredNo || (row.registeredNo || '').includes(filterRegisteredNo)
    const matchStatus = !filterStatus || row.status === filterStatus
    const matchZone = !filterZone || row.zoneName === filterZone
    const matchBranch = !filterBranch || row.branchName === filterBranch
    const matchState = !filterState || row.state === filterState
    const matchCoord = !filterCoordinator || (row.mappedCoordinators || []).includes(filterCoordinator)
    const matchTech = !filterTechnician || row.technicianName === filterTechnician

    let matchDate = true
    if (filterDateFrom || filterDateTo) {
      const created = row.createdAt ? new Date(row.createdAt) : null
      if (!created || Number.isNaN(created.getTime())) {
        matchDate = false
      } else {
        if (filterDateFrom) {
          const from = new Date(`${filterDateFrom}T00:00:00`)
          if (created < from) matchDate = false
        }
        if (filterDateTo) {
          const to = new Date(`${filterDateTo}T23:59:59.999`)
          if (created > to) matchDate = false
        }
      }
    }

    return matchSearch && matchCNo && matchRNo && matchStatus && matchZone && matchBranch && matchState && matchCoord && matchTech && matchDate
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage)

  const COLS = ['#','Complaint No','Customer Name','Registered No','Address','Product',
    'Assigned Details','Service Type','Status','Complaint Date','Warranty Status',
    'Service Charge','Symptoms','Defect','Repair','Created By','Updated date','Updated By']

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">All Complaint</h1>

      {/* Search Panel */}
      <div className="bg-white rounded shadow p-5 mb-4 space-y-4">
        <h2 className="text-base font-semibold text-gray-700">Search Complaint</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Complaint Number</label>
            <input type="text" value={filterComplaintNo} onChange={e => { setFilterComplaintNo(e.target.value); setPage(1) }}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Registered Number</label>
            <input type="text" value={filterRegisteredNo} onChange={e => { setFilterRegisteredNo(e.target.value); setPage(1) }}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Complaint Status</label>
            <div className="relative">
              <SearchableSelect value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1) }}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white appearance-none">
                <option value="">Select</option>
                {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
              </SearchableSelect>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">From Date</label>
            <input type="date" value={filterDateFrom} onChange={e => { setFilterDateFrom(e.target.value); setPage(1) }}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">To Date</label>
            <input type="date" value={filterDateTo} onChange={e => { setFilterDateTo(e.target.value); setPage(1) }}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
        </div>

        {/* Hierarchy Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end pt-2 border-t border-gray-100">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Zone</label>
            <SearchableSelect value={filterZone} onChange={e => { setFilterZone(e.target.value); setFilterBranch(''); setFilterState(''); setPage(1) }}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
              <option value="">All Zones</option>
              {zoneOptions.map(z => <option key={z}>{z}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Branch</label>
            <SearchableSelect value={filterBranch} onChange={e => { setFilterBranch(e.target.value); setFilterState(''); setPage(1) }}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
              <option value="">All Branches</option>
              {branchOptions.map(b => <option key={b}>{b}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">State</label>
            <SearchableSelect value={filterState} onChange={e => { setFilterState(e.target.value); setPage(1) }}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
              <option value="">All States</option>
              {stateOptions.map(s => <option key={s}>{s}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Coordinator</label>
            <SearchableSelect value={filterCoordinator} onChange={e => { setFilterCoordinator(e.target.value); setPage(1) }}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
              <option value="">All Coordinators</option>
              {coordOptions.map(c => <option key={c}>{c}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Technician</label>
            <SearchableSelect value={filterTechnician} onChange={e => { setFilterTechnician(e.target.value); setPage(1) }}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
              <option value="">All Technicians</option>
              {techOptions.map(t => <option key={t}>{t}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setPage(1)}
              className="px-6 py-2 text-white font-medium rounded text-sm flex-1"
              style={{ background: '#0a2d5e' }}>
              Search
            </button>
            {(filterComplaintNo || filterRegisteredNo || filterStatus || filterDateFrom || filterDateTo || filterZone || filterBranch || filterState || filterCoordinator || filterTechnician) && (
              <button
                type="button"
                onClick={() => {
                  setFilterComplaintNo('')
                  setFilterRegisteredNo('')
                  setFilterStatus('')
                  setFilterDateFrom('')
                  setFilterDateTo('')
                  setFilterZone('')
                  setFilterBranch('')
                  setFilterState('')
                  setFilterCoordinator('')
                  setFilterTechnician('')
                  setPage(1)
                }}
                className="px-3 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-700">Complaint : {filtered.length}</span>
            <button className="text-gray-400 hover:text-gray-600 p-0.5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
              </svg>
            </button>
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
          <table className="text-sm" style={{ minWidth: '1600px' }}>
            <thead>
              <tr className="border-b border-gray-200">
                {COLS.map(col => (
                  <th key={col} className="text-left py-2 px-3 text-gray-600 font-semibold text-xs whitespace-nowrap">
                    {col}
                    {['Complaint No','Customer Name','Registered No'].includes(col) && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="inline ml-1 text-gray-400">
                        <path d="M12 5.83L15.17 9l1.41-1.41L12 3 7.41 7.59 8.83 9 12 5.83zm0 12.34L8.83 15l-1.41 1.41L12 21l4.59-4.59L15.17 15 12 18.17z"/>
                      </svg>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={COLS.length} className="text-center py-8 text-gray-400">Loading complaints...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={COLS.length} className="text-center py-8 text-gray-400">No data available</td></tr>
              ) : paginated.map((row, i) => (
                <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-500">{(page - 1) * rowsPerPage + i + 1}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <button onClick={() => navigate(`/complaint/edit/${row.id}`)}
                        className="text-blue-600 hover:underline font-medium text-sm">
                        {row.complaintNo}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/complaint/report/${row.id}`)}
                        title="View / Print Service Report"
                        className="px-1.5 py-0.5 text-[11px] font-medium text-[#0a2d5e] bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
                      >
                        Report
                      </button>
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-700">{row.customerName}</span>
                      <span className="px-2 py-0.5 rounded text-xs font-semibold text-white"
                        style={{ background: STATUS_COLORS[row.activeStatus] || '#00897B' }}>
                        {row.activeStatus}
                      </span>
                    </div>
                  </td>
                  <td className="py-2 px-3 text-gray-700">{row.registeredNo}</td>
                  <td className="py-2 px-3 text-gray-700">{row.address}</td>
                  <td className="py-2 px-3 text-gray-700 max-w-xs truncate" title={row.product}>{row.product}</td>
                  <td className="py-2 px-3 text-gray-700">{row.assignedDetails}</td>
                  <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.serviceType}</td>
                  <td className="py-2 px-3">
                    <span className="px-2 py-0.5 rounded text-xs font-semibold text-white whitespace-nowrap"
                      style={{ background: STATUS_COLORS[row.status] || '#757575' }}>
                      {row.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-gray-700 text-xs whitespace-nowrap">{row.complaintDate}</td>
                  <td className="py-2 px-3 text-gray-500 text-xs">{row.warrantyStatus || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.serviceCharge || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.symptoms || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.defect || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.repair || ''}</td>
                  <td className="py-2 px-3 text-gray-700">{row.createdBy}</td>
                  <td className="py-2 px-3 text-gray-500 text-xs">{row.updatedDate || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.updatedBy || ''}</td>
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
