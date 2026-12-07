import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect, useMemo } from 'react'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

export default function MyInventory() {
  const { user } = useAuth()
  const [stock, setStock] = useState([])
  const [bills, setBills] = useState([])
  const [movements, setMovements] = useState([])
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [itemTypeFilter, setItemTypeFilter] = useState('')
  const [conditionFilter, setConditionFilter] = useState('')
  const [search, setSearch] = useState('')

  // Modal state for consuming Fresh -> Defective or Transit Broken (Fresh -> Broken)
  const [actionRow, setActionRow] = useState(null)
  const [toCondition, setToCondition] = useState('Defective')
  const [moveQty, setMoveQty] = useState(1)
  const [complaintNo, setComplaintNo] = useState('')
  const [remarks, setRemarks] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const [myData, movList, compList] = await Promise.all([
        api.inventory.my(),
        api.inventory.listMovements().catch(() => []),
        api.complaints.list().catch(() => []),
      ])
      setStock(myData.stock || [])
      setBills(myData.bills || [])
      setMovements(movList)
      setComplaints(compList)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredStock = useMemo(() => {
    return stock.filter(row => {
      const cond = row.stockCondition || 'Fresh'
      if (itemTypeFilter && row.itemType !== itemTypeFilter) return false
      if (conditionFilter && cond !== conditionFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const hay = `${row.itemName} ${row.itemCode} ${cond} ${row.category} ${row.productGroup}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [stock, itemTypeFilter, conditionFilter, search])

  const freshQty = stock.filter(s => (s.stockCondition || 'Fresh') === 'Fresh').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
  const defectiveQty = stock.filter(s => s.stockCondition === 'Defective').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
  const brokenQty = stock.filter(s => s.stockCondition === 'Broken').reduce((a, b) => a + (Number(b.quantity) || 0), 0)

  const openModal = (row, cond) => {
    setActionRow(row)
    setToCondition(cond)
    setMoveQty(1)
    setComplaintNo('')
    setRemarks('')
  }

  const handleSubmitMove = async (e) => {
    e.preventDefault()
    if (!actionRow) return
    setSubmitting(true)
    try {
      await api.inventory.consume({
        itemType: actionRow.itemType,
        itemId: actionRow.itemId,
        quantity: Number(moveQty),
        toCondition,
        complaintNo: toCondition === 'Defective' ? complaintNo : '',
        remarks,
      })
      setActionRow(null)
      await loadData()
    } catch (err) {
      alert(err.message || 'Failed to update stock condition.')
    } finally {
      setSubmitting(false)
    }
  }

  const condBadge = (cond) => {
    const c = cond || 'Fresh'
    if (c === 'Defective') return 'bg-amber-100 text-amber-800'
    if (c === 'Broken') return 'bg-red-100 text-red-700'
    return 'bg-emerald-100 text-emerald-800'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl text-slate-800 font-semibold">My Inventory</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Fresh, Defective (complaint-consumed), and Broken (transit-damaged) stock for {user?.name || user?.username} ({user?.userType})
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Fresh Stock Qty</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{freshQty}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Defective (Consumed) Qty</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{defectiveQty}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Broken (Transit) Qty</div>
          <div className="text-2xl font-bold text-red-700 mt-1">{brokenQty}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Bills Received</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{bills.length}</div>
        </div>
      </div>

      {/* My Stock Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">My Stock ({filteredStock.length})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <SearchableSelect
              value={itemTypeFilter}
              onChange={e => setItemTypeFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              <option value="">All Types</option>
              <option value="Product">Products</option>
              <option value="SparePart">Spare Parts</option>
            </SearchableSelect>
            <SearchableSelect
              value={conditionFilter}
              onChange={e => setConditionFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              <option value="">All Conditions</option>
              <option value="Fresh">Fresh</option>
              <option value="Defective">Defective</option>
              <option value="Broken">Broken</option>
            </SearchableSelect>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search item, code, category..."
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2.5 px-3 text-xs">#</th>
                <th className="text-left py-2.5 px-3 text-xs">Type</th>
                <th className="text-left py-2.5 px-3 text-xs">Condition</th>
                <th className="text-left py-2.5 px-3 text-xs">Item Name</th>
                <th className="text-left py-2.5 px-3 text-xs">Model / Code</th>
                <th className="text-left py-2.5 px-3 text-xs">Category</th>
                <th className="text-right py-2.5 px-3 text-xs">Quantity</th>
                <th className="text-center py-2.5 px-3 text-xs">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-8 text-slate-400">Loading your inventory...</td></tr>
              ) : filteredStock.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    No inventory items found.
                  </td>
                </tr>
              ) : (
                filteredStock.map((row, idx) => {
                  const cond = row.stockCondition || 'Fresh'
                  return (
                    <tr key={row._id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${row.itemType === 'Product' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                          {row.itemType === 'Product' ? 'Product' : 'Spare Part'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${condBadge(cond)}`}>
                          {cond}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">{row.itemName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{row.itemCode || '—'}</td>
                      <td className="py-2.5 px-3 text-slate-600">{row.category || '—'}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                          {row.quantity}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {cond === 'Fresh' && Number(row.quantity) > 0 ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => openModal(row, 'Defective')}
                              className="px-2.5 py-1 text-xs font-medium bg-amber-50 text-amber-800 hover:bg-amber-100 rounded-lg"
                            >
                              Use in Complaint
                            </button>
                            <button
                              type="button"
                              onClick={() => openModal(row, 'Broken')}
                              className="px-2.5 py-1 text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 rounded-lg"
                            >
                              Transit Broken
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Condition Movement History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-800 mb-3">
          Consumption &amp; Transit Damage History ({movements.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 px-3 text-xs">Item</th>
                <th className="text-left py-2 px-3 text-xs">From → To</th>
                <th className="text-right py-2 px-3 text-xs">Qty</th>
                <th className="text-left py-2 px-3 text-xs">Complaint No</th>
                <th className="text-left py-2 px-3 text-xs">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {movements.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-6 text-slate-400">No consumption or transit damage recorded yet.</td></tr>
              ) : (
                movements.map(m => (
                  <tr key={m._id} className="border-b border-slate-100">
                    <td className="py-2 px-3 font-medium text-slate-800">{m.itemName} ({m.itemType})</td>
                    <td className="py-2 px-3 text-xs">
                      <span className="text-emerald-700 font-medium">{m.fromCondition}</span> →{' '}
                      <span className={m.toCondition === 'Defective' ? 'text-amber-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {m.toCondition}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-semibold">{m.quantity}</td>
                    <td className="py-2 px-3 text-blue-700 font-medium">{m.complaintNo || '—'}</td>
                    <td className="py-2 px-3 text-slate-600">{m.remarks || m.reason || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Incoming Bills History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-800 mb-3">Bills Received ({bills.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 px-3 text-xs">Bill No</th>
                <th className="text-left py-2 px-3 text-xs">Date</th>
                <th className="text-left py-2 px-3 text-xs">Items</th>
                <th className="text-right py-2 px-3 text-xs">Total Amount</th>
                <th className="text-left py-2 px-3 text-xs">Issued By</th>
              </tr>
            </thead>
            <tbody>
              {bills.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-6 text-slate-400">No bills received yet.</td></tr>
              ) : (
                bills.map(b => (
                  <tr key={b._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-emerald-700">{b.billNo}</td>
                    <td className="py-2.5 px-3 text-slate-600">{b.billDate}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {(b.items || []).map((it, i) => (
                        <div key={i} className="text-xs">
                          <span className="font-medium">{it.itemName}</span> ({it.itemType} · {it.stockCondition || 'Fresh'}) × {it.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                      ₹{Number(b.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{b.createdBy}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Consume / Mark Broken Modal */}
      {actionRow && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setActionRow(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-800">
                {toCondition === 'Defective'
                  ? 'Consume Against Complaint (Fresh → Defective)'
                  : 'Report Transit Damage (Fresh → Broken)'}
              </h3>
              <button onClick={() => setActionRow(null)} className="text-slate-400 hover:text-slate-700 text-lg font-bold">×</button>
            </div>

            <form onSubmit={handleSubmitMove} className="space-y-4">
              <div className="text-xs bg-slate-50 p-3 rounded-lg">
                <div className="font-semibold text-slate-800">{actionRow.itemName}</div>
                <div className="text-slate-500">Available Fresh Stock: {actionRow.quantity}</div>
              </div>

              {toCondition === 'Defective' && (
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">
                    Complaint No <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    required
                    value={complaintNo}
                    onChange={e => setComplaintNo(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select Complaint</option>
                    {complaints.map(c => (
                      <option key={c._id} value={c.complaintNo}>
                        {c.complaintNo} — {c.name || 'Customer'} ({c.status})
                      </option>
                    ))}
                  </SearchableSelect>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">Quantity</label>
                <input
                  type="number"
                  min="1"
                  max={actionRow.quantity}
                  required
                  value={moveQty}
                  onChange={e => setMoveQty(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">Remarks</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  placeholder={toCondition === 'Defective' ? 'Replaced on site' : 'Damaged during transit'}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setActionRow(null)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ background: toCondition === 'Defective' ? '#b45309' : '#b91c1c' }}
                  className="px-5 py-2 text-white rounded-lg text-sm font-medium disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : (toCondition === 'Defective' ? 'Move to Defective' : 'Move to Broken')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
