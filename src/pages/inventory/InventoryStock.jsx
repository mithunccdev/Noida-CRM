import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

export default function InventoryStock() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isPrivileged = ['Admin', 'Dispatch', 'Commercial'].includes(user?.userType)

  const [stock, setStock] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('central') // 'central' | 'users'
  const [itemTypeFilter, setItemTypeFilter] = useState('')
  const [conditionFilter, setConditionFilter] = useState('')
  const [userFilter, setUserFilter] = useState('')
  const [search, setSearch] = useState('')

  // Modal for marking Transit Broken or Complaint Defective
  const [actionRow, setActionRow] = useState(null)
  const [toCondition, setToCondition] = useState('Broken')
  const [moveQty, setMoveQty] = useState(1)
  const [complaintNo, setComplaintNo] = useState('')
  const [moveRemarks, setMoveRemarks] = useState('')
  const [moving, setMoving] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [stockData, usersData] = await Promise.all([
        api.inventory.list(),
        isPrivileged ? api.users.list().catch(() => []) : Promise.resolve([]),
      ])
      setStock(stockData)
      setUsers(usersData)
    } catch (err) {
      console.error(err)
      setStock([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const centralStock = useMemo(() => stock.filter(s => s.ownerId === 'CENTRAL'), [stock])
  const userStock = useMemo(() => stock.filter(s => s.ownerId !== 'CENTRAL'), [stock])

  const activeRows = useMemo(() => {
    const base = tab === 'central' ? centralStock : userStock
    return base.filter(row => {
      const cond = row.stockCondition || 'Fresh'
      if (itemTypeFilter && row.itemType !== itemTypeFilter) return false
      if (conditionFilter && cond !== conditionFilter) return false
      if (tab === 'users' && userFilter && row.ownerId !== userFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const hay = `${row.itemName} ${row.itemCode} ${row.category} ${row.productGroup} ${cond} ${row.ownerName || ''} ${row.ownerUsername || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [tab, centralStock, userStock, itemTypeFilter, conditionFilter, userFilter, search])

  const openActionModal = (row, defaultCond = 'Broken') => {
    setActionRow(row)
    setToCondition(defaultCond)
    setMoveQty(1)
    setComplaintNo('')
    setMoveRemarks('')
  }

  const handleConditionMove = async (e) => {
    e.preventDefault()
    if (!actionRow) return
    setMoving(true)
    try {
      await api.inventory.consume({
        ownerId: actionRow.ownerId,
        itemType: actionRow.itemType,
        itemId: actionRow.itemId,
        quantity: Number(moveQty),
        toCondition,
        complaintNo: toCondition === 'Defective' ? complaintNo : '',
        remarks: moveRemarks,
      })
      setActionRow(null)
      await fetchData()
    } catch (err) {
      alert(err.message || 'Failed to update stock condition.')
    } finally {
      setMoving(false)
    }
  }

  const condBadge = (cond) => {
    const c = cond || 'Fresh'
    if (c === 'Defective') return 'bg-amber-100 text-amber-800'
    if (c === 'Broken') return 'bg-red-100 text-red-700'
    return 'bg-emerald-100 text-emerald-800'
  }

  const stats = useMemo(() => {
    const centralProducts = centralStock.filter(s => s.itemType === 'Product').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
    const centralSpares = centralStock.filter(s => s.itemType === 'SparePart').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
    const userHeldTotal = userStock.reduce((a, b) => a + (Number(b.quantity) || 0), 0)
    return {
      centralSkus: centralStock.filter(s => (Number(s.quantity) || 0) > 0).length,
      centralProducts,
      centralSpares,
      userHeldTotal,
    }
  }, [centralStock, userStock])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">Inventory Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">Central warehouse &amp; user-allocated stock of products and spare parts</p>
        </div>
        {isPrivileged && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/inventory/purchase')}
              style={{ background: '#0a2d5e' }}
              className="px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90"
            >
              + Purchase Entry
            </button>
            <button
              onClick={() => navigate('/inventory/billing')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg"
            >
              + Bill / Move to User
            </button>
          </div>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Active Central SKUs</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{stats.centralSkus}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Central Products Qty</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{stats.centralProducts}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Central Spare Parts Qty</div>
          <div className="text-2xl font-bold text-indigo-700 mt-1">{stats.centralSpares}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Stock Billed to Users</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.userHeldTotal}</div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('central')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${tab === 'central' ? 'bg-[#0a2d5e] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              Central Warehouse ({centralStock.length})
            </button>
            {isPrivileged && (
              <button
                onClick={() => setTab('users')}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium ${tab === 'users' ? 'bg-[#0a2d5e] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                User Inventories ({userStock.length})
              </button>
            )}
          </div>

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

            {tab === 'users' && isPrivileged && (
              <SearchableSelect
                value={userFilter}
                onChange={e => setUserFilter(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
              >
                <option value="">All Users</option>
                {users.map(u => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.username} · {u.userType})
                  </option>
                ))}
              </SearchableSelect>
            )}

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
                {tab === 'users' && <th className="text-left py-2.5 px-3 text-xs">User</th>}
                <th className="text-left py-2.5 px-3 text-xs">Type</th>
                <th className="text-left py-2.5 px-3 text-xs">Condition</th>
                <th className="text-left py-2.5 px-3 text-xs">Item Name</th>
                <th className="text-left py-2.5 px-3 text-xs">Model / Code</th>
                <th className="text-left py-2.5 px-3 text-xs">Category</th>
                <th className="text-left py-2.5 px-3 text-xs">Product Group</th>
                <th className="text-left py-2.5 px-3 text-xs">HSN</th>
                <th className="text-right py-2.5 px-3 text-xs">Last Rate</th>
                <th className="text-right py-2.5 px-3 text-xs">Available Qty</th>
                {isPrivileged && <th className="text-center py-2.5 px-3 text-xs">Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={tab === 'users' ? 12 : 11} className="text-center py-8 text-slate-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : activeRows.length === 0 ? (
                <tr>
                  <td colSpan={tab === 'users' ? 12 : 11} className="text-center py-8 text-slate-400">
                    No inventory records found. Use Purchase Entry to add products &amp; spare parts.
                  </td>
                </tr>
              ) : (
                activeRows.map((row, idx) => {
                  const cond = row.stockCondition || 'Fresh'
                  return (
                  <tr key={row._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    {tab === 'users' && (
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-800">{row.ownerName}</div>
                        <div className="text-xs text-slate-500">{row.ownerUsername} · {row.ownerRole}</div>
                      </td>
                    )}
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
                    <td className="py-2.5 px-3 text-slate-600">{row.productGroup || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.hsn || '—'}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">₹{Number(row.lastUnitPrice || 0).toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${Number(row.quantity) > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                        {row.quantity}
                      </span>
                    </td>
                    {isPrivileged && (
                      <td className="py-2.5 px-3 text-center">
                        {cond === 'Fresh' && Number(row.quantity) > 0 ? (
                          <button
                            type="button"
                            onClick={() => openActionModal(row, 'Broken')}
                            className="text-xs font-medium text-amber-700 hover:underline"
                          >
                            Mark Defective/Broken
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Condition Move Modal */}
      {actionRow && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setActionRow(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-800">Move Fresh Stock → Defective / Broken</h3>
              <button onClick={() => setActionRow(null)} className="text-slate-400 hover:text-slate-700 text-lg font-bold">×</button>
            </div>
            <form onSubmit={handleConditionMove} className="space-y-4">
              <div className="text-xs bg-slate-50 p-3 rounded-lg">
                <div className="font-semibold text-slate-800">{actionRow.itemName}</div>
                <div className="text-slate-500">Available Fresh: {actionRow.quantity}</div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">Target Category</label>
                <SearchableSelect
                  value={toCondition}
                  onChange={e => setToCondition(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="Broken">Broken (Transit Damage)</option>
                  <option value="Defective">Defective (Complaint Consumption)</option>
                </SearchableSelect>
              </div>
              {toCondition === 'Defective' && (
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">Complaint Number</label>
                  <input
                    type="text"
                    value={complaintNo}
                    onChange={e => setComplaintNo(e.target.value)}
                    placeholder="e.g. KVT261205..."
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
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
                  value={moveRemarks}
                  onChange={e => setMoveRemarks(e.target.value)}
                  placeholder="Transit damage / defective note"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setActionRow(null)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm">Cancel</button>
                <button type="submit" disabled={moving} style={{ background: '#0a2d5e' }} className="px-5 py-2 text-white rounded-lg text-sm font-medium disabled:opacity-60">
                  {moving ? 'Updating...' : 'Confirm Move'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
