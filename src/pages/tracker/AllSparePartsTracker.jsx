import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { api } from '../../lib/api'

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1',
  'Uttarakhand','West Bengal','Uttar Pradesh West','Uttar Pradesh East 2']

const COLS = ['#','Region/Area','Date of Spare Part requisition','Request No','Complaint No','Dealer Name',
  'Customer Name','Contact No.','Address','Technician Name','Category','Product Model No / SKU','Product Name',
  'Spare Part SKU / Code','Spare Part Name','Spare Type','Quantity','Link Folder','Remark','Status',
  'Customer Service Complaint received on','Customer Service Approval Date','Customer Service Remarks',
  'Order No','Order Date','Dispatch Invoice Number','Dispatch Date','Dispatch Remarks','Action']

export default function AllSparePartsTracker() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ dateFrom: '', dateTo: '', complaintNo: '', registeredNo: '', state: '' })
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const setF = (k, v) => setFilters(f => ({ ...f, [k]: v }))
  useEffect(() => {
    api.sparePartsTracker.list()
      .then(res => {
        const flat = []
        res.forEach(doc => {
          const rows = Array.isArray(doc.rows) && doc.rows.length > 0 ? doc.rows : [{}]
          rows.forEach((r, idx) => {
            flat.push({ ...r, ...doc, id: `${doc._id}-${idx}` })
          })
        })
        setData(flat)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filtered = data.filter(row =>
    !search || Object.values(row).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  )
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage)

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">All Spare Parts Tracker</h1>

      {/* Search Panel */}
      <div className="bg-white rounded shadow p-5 mb-4">
        <h2 className="text-base font-semibold text-gray-700 mb-4">Search Spare Parts Tracker</h2>
        <div className="grid grid-cols-5 gap-4 items-end">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Date Range</label>
            <input type="date" value={filters.dateFrom} onChange={e => setF('dateFrom', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">to</label>
            <input type="date" value={filters.dateTo} onChange={e => setF('dateTo', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Complaint Number</label>
            <input type="text" value={filters.complaintNo} onChange={e => setF('complaintNo', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Registered Number</label>
            <input type="text" value={filters.registeredNo} onChange={e => setF('registeredNo', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">State</label>
            <SearchableSelect value={filters.state} onChange={e => setF('state', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {STATES.map(s => <option key={s}>{s}</option>)}
            </SearchableSelect>
          </div>
        </div>
        <div className="mt-4">
          <button onClick={() => setPage(1)}
            className="px-8 py-2 text-white font-medium rounded text-sm"
            style={{ background: '#0a2d5e' }}>
            Search
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-700">Total : {filtered.length}</span>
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
          <table className="text-sm" style={{ minWidth: '3000px' }}>
            <thead>
              <tr className="border-b border-gray-200">
                {COLS.map(col => (
                  <th key={col} className="text-left py-2 px-3 text-gray-600 font-semibold text-xs whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={COLS.length} className="text-center py-8 text-gray-400">Loading data...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={COLS.length} className="text-center py-8 text-gray-400">No data available</td></tr>
              ) : paginated.map((row, i) => (
                <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-500">{(page - 1) * rowsPerPage + i + 1}</td>
                  <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.state || row.region}</td>
                  <td className="py-2 px-3 text-gray-700 text-xs whitespace-nowrap">{row.createdAt ? new Date(row.createdAt).toLocaleString() : row.date}</td>
                  <td className="py-2 px-3 font-medium text-indigo-700 whitespace-nowrap">{row.requestNo || row.complaintNo}</td>
                  <td className="py-2 px-3 text-blue-600 font-medium whitespace-nowrap">{row.complaintNo}</td>
                  <td className="py-2 px-3 text-gray-700">{row.dealer}</td>
                  <td className="py-2 px-3 text-gray-700">{row.customerName || row.customer}</td>
                  <td className="py-2 px-3 text-gray-700">{row.contactNo || row.contact}</td>
                  <td className="py-2 px-3 text-gray-700 max-w-xs truncate" title={row.address}>{row.address}</td>
                  <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.technician}</td>
                  <td className="py-2 px-3 text-gray-700">{row.category}</td>
                  <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.productModelNo || '-'}</td>
                  <td className="py-2 px-3 text-gray-700 max-w-xs truncate" title={row.productName || row.product}>{row.productName || row.product || '-'}</td>
                  <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.sparePartCode || '-'}</td>
                  <td className="py-2 px-3 text-gray-700 max-w-xs truncate" title={row.sparePartName || row.sparePart}>{row.sparePartName || row.sparePart || '-'}</td>
                  <td className="py-2 px-3 text-gray-500 text-xs">{row.spareType}</td>
                  <td className="py-2 px-3 text-gray-700">{row.quantity}</td>
                  <td className="py-2 px-3 text-gray-500">{row.linkFolder}</td>
                  <td className="py-2 px-3 text-gray-500 max-w-xs truncate">{row.remark}</td>
                  <td className="py-2 px-3">
                    <span className="px-2 py-0.5 rounded text-xs font-medium border border-gray-300 text-gray-700">{row.status || 'New'}</span>
                  </td>
                  <td className="py-2 px-3 text-gray-700 text-xs whitespace-nowrap">{row.csReceived || ''}</td>
                  <td className="py-2 px-3 text-gray-500 text-xs">{row.csApproval || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.csRemarks || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.orderNo || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.orderDate || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.dispatchInvoice || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.dispatchDate || ''}</td>
                  <td className="py-2 px-3 text-gray-500">{row.dispatchRemarks || ''}</td>
                  <td className="py-2 px-3">
                    <button className="text-blue-600 hover:underline text-xs">Edit</button>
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
