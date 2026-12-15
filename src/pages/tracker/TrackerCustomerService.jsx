import SearchableSelect from '../../components/SearchableSelect'
import TrackerActionModal from '../../components/TrackerActionModal'
import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

const VIEW_TITLES = {
  '1': 'SP Approval',
  '2': 'Update Order NO',
  '3': 'Dispatch',
  '4': 'Hold',
  '5': 'Rejected',
  '6': 'Approved',
}

const STATUS_BADGE = {
  'Requested': 'bg-purple-100 text-purple-800 border-purple-200',
  'Pending Approval': 'bg-amber-100 text-amber-800 border-amber-200',
  'Approved': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Hold': 'bg-orange-100 text-orange-800 border-orange-200',
  'Rejected': 'bg-red-100 text-red-800 border-red-200',
  'Order Updated': 'bg-blue-100 text-blue-800 border-blue-200',
  'Dispatched': 'bg-teal-100 text-teal-800 border-teal-200',
}

export default function TrackerCustomerService() {
  const { view } = useParams()
  const { user } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [saving, setSaving] = useState(false)

  const title = VIEW_TITLES[view] || 'Tracker'
  const canAct = !['ViewOnly', 'Distributor', 'Technician', 'Customer'].includes(user?.userType)
  const showActions = canAct && ['1', '2', '3', '4'].includes(view)

  const fetchData = useCallback(() => {
    setLoading(true)
    api.sparePartsTracker.list()
      .then(res => {
        let flat = []
        res.forEach(doc => {
          const rows = Array.isArray(doc.rows) && doc.rows.length > 0 ? doc.rows : [{}]
          rows.forEach((r, idx) => {
            flat.push({ ...r, ...doc, id: `${doc._id}-${idx}` })
          })
        })

        if (view === '1') {
          flat = flat.filter(r => !r.status || r.status === 'Pending Approval' || r.status === 'New' || r.status === 'Pending')
        } else if (view === '2') {
          flat = flat.filter(r => r.status === 'Approved')
        } else if (view === '3') {
          flat = flat.filter(r => r.status === 'Order Updated' || r.status === 'Dispatched')
        } else if (view === '4') {
          flat = flat.filter(r => r.status === 'Hold')
        } else if (view === '5') {
          flat = flat.filter(r => r.status === 'Rejected')
        } else if (view === '6') {
          flat = flat.filter(r => r.status === 'Approved')
        }

        setData(flat)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [view])

  useEffect(() => {
    setPage(1)
    fetchData()
  }, [fetchData])

  const handleConfirm = async (payload) => {
    if (!modal?.doc?._id) return
    setSaving(true)
    try {
      await api.sparePartsTracker.update(modal.doc._id, payload)
      setModal(null)
      fetchData()
    } catch (err) {
      alert(err.message || 'Failed to update request')
    } finally {
      setSaving(false)
    }
  }

  const filtered = data.filter(row =>
    !search || Object.values(row).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  )
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage)

  const COLS = [
    '#',
    ...(showActions ? ['Actions'] : []),
    'Request No',
    'Complaint No',
    'Region/Area',
    'Date of Requisition',
    'Dealer Name',
    'Customer Name',
    'Contact No.',
    'Address',
    'Technician Name',
    'Category',
    'Product Model No / SKU',
    'Product Name',
    'Spare Part SKU / Code',
    'Spare Part Name',
    'Quantity',
    'Remarks',
    'Status',
    ...(view === '3' ? ['Order No', 'Order Date', 'Dispatch Invoice', 'Dispatch Date', 'Dispatch Remarks'] : []),
    ...(view === '4' || view === '5' ? ['Review Remarks'] : []),
  ]

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">
        {view === '1' ? 'SP Approval' : `All Tracker ${title}`}
      </h1>
      <div className="bg-white rounded shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-700">Total : {filtered.length}</span>
          </div>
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
          <table className="text-sm" style={{ minWidth: '1800px' }}>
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
                  {showActions && (
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {view === '1' && (
                          <>
                            <button onClick={() => setModal({ mode: 'approve', doc: row })} className="px-2 py-1 rounded text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700">Approve</button>
                            <button onClick={() => setModal({ mode: 'hold', doc: row })} className="px-2 py-1 rounded text-xs font-medium bg-amber-500 text-white hover:bg-amber-600">Hold</button>
                            <button onClick={() => setModal({ mode: 'reject', doc: row })} className="px-2 py-1 rounded text-xs font-medium bg-red-600 text-white hover:bg-red-700">Reject</button>
                          </>
                        )}
                        {view === '2' && (
                          <button onClick={() => setModal({ mode: 'order', doc: row })} className="px-2.5 py-1 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700">Update Order No</button>
                        )}
                        {view === '3' && row.status === 'Order Updated' && (
                          <button onClick={() => setModal({ mode: 'dispatch', doc: row })} className="px-2.5 py-1 rounded text-xs font-medium bg-teal-600 text-white hover:bg-teal-700">Mark Dispatched</button>
                        )}
                        {view === '3' && row.status === 'Dispatched' && (
                          <span className="text-xs text-teal-700 font-medium">Completed</span>
                        )}
                        {view === '4' && (
                          <>
                            <button onClick={() => setModal({ mode: 'approve', doc: row })} className="px-2 py-1 rounded text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700">Re-Approve</button>
                            <button onClick={() => setModal({ mode: 'reject', doc: row })} className="px-2 py-1 rounded text-xs font-medium bg-red-600 text-white hover:bg-red-700">Reject</button>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                  <td className="py-2 px-3 font-medium text-indigo-700 whitespace-nowrap">{row.requestNo || row.complaintNo}</td>
                  <td className="py-2 px-3 text-blue-600 font-medium whitespace-nowrap">{row.complaintNo}</td>
                  <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.state || row.region}</td>
                  <td className="py-2 px-3 text-gray-700 text-xs whitespace-nowrap">{row.createdAt ? new Date(row.createdAt).toLocaleString() : row.date}</td>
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
                  <td className="py-2 px-3 text-gray-700">{row.quantity}</td>
                  <td className="py-2 px-3 text-gray-500 max-w-xs truncate" title={row.remark}>{row.remark}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_BADGE[row.status] || 'border-gray-300 text-gray-700'}`}>
                      {row.status || 'New'}
                    </span>
                  </td>
                  {view === '3' && (
                    <>
                      <td className="py-2 px-3 text-gray-700">{row.orderNo || ''}</td>
                      <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.orderDate || ''}</td>
                      <td className="py-2 px-3 text-gray-700">{row.dispatchInvoice || ''}</td>
                      <td className="py-2 px-3 text-gray-700 whitespace-nowrap">{row.dispatchDate || ''}</td>
                      <td className="py-2 px-3 text-gray-500">{row.dispatchRemarks || ''}</td>
                    </>
                  )}
                  {(view === '4' || view === '5') && (
                    <td className="py-2 px-3 text-gray-600">{row.csRemarks || ''}</td>
                  )}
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

      <TrackerActionModal modal={modal} onClose={() => setModal(null)} onConfirm={handleConfirm} saving={saving} />
    </div>
  )
}
