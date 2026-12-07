import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { USER_TYPES } from '../../lib/permissions'
import SearchableSelect from '../../components/SearchableSelect'

export default function AllUsersInventory() {
  const navigate = useNavigate()
  const [stock, setStock] = useState([])
  const [users, setUsers] = useState([])
  const [billings, setBillings] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedUserId, setSelectedUserId] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [itemTypeFilter, setItemTypeFilter] = useState('')
  const [conditionFilter, setConditionFilter] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.inventory.list().catch(() => []),
      api.users.list().catch(() => []),
      api.inventory.listBillings().catch(() => []),
    ])
      .then(([stockData, usersData, billData]) => {
        setStock(stockData.filter(s => s.ownerId !== 'CENTRAL'))
        setUsers(usersData)
        setBillings(billData)
      })
      .finally(() => setLoading(false))
  }, [])

  // Per-user summary across all users
  const userSummaries = useMemo(() => {
    return users
      .filter(u => !roleFilter || u.userType === roleFilter)
      .filter(u => {
        if (!search) return true
        const q = search.toLowerCase()
        return (
          (u.name || '').toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          (u.userType || '').toLowerCase().includes(q)
        )
      })
      .map(u => {
        const items = stock.filter(s => s.ownerId === u._id)
        const productQty = items
          .filter(s => s.itemType === 'Product')
          .reduce((a, b) => a + (Number(b.quantity) || 0), 0)
        const spareQty = items
          .filter(s => s.itemType === 'SparePart')
          .reduce((a, b) => a + (Number(b.quantity) || 0), 0)
        const billsCount = billings.filter(b => b.billedToUserId === u._id).length
        return {
          ...u,
          skuCount: items.filter(s => (Number(s.quantity) || 0) > 0).length,
          productQty,
          spareQty,
          totalQty: productQty + spareQty,
          billsCount,
        }
      })
  }, [users, stock, billings, roleFilter, search])

  const filteredStock = useMemo(() => {
    return stock.filter(row => {
      const cond = row.stockCondition || 'Fresh'
      if (selectedUserId && row.ownerId !== selectedUserId) return false
      if (roleFilter && row.ownerRole !== roleFilter) return false
      if (itemTypeFilter && row.itemType !== itemTypeFilter) return false
      if (conditionFilter && cond !== conditionFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const hay = `${row.ownerName || ''} ${row.ownerUsername || ''} ${row.itemName} ${row.itemCode} ${cond} ${row.category} ${row.productGroup}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [stock, selectedUserId, roleFilter, itemTypeFilter, conditionFilter, search])

  const totalProductsHeld = stock.filter(s => s.itemType === 'Product').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
  const totalSparesHeld = stock.filter(s => s.itemType === 'SparePart').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
  const usersWithStockCount = new Set(stock.filter(s => (Number(s.quantity) || 0) > 0).map(s => s.ownerId)).size

  const selectedUserObj = users.find(u => u._id === selectedUserId)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">All Users Inventory</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admin view of products &amp; spare parts held by every user across the system
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate('/inventory')}
            className="px-4 py-2 border border-slate-300 bg-white text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
          >
            Central Warehouse
          </button>
          <button
            onClick={() => navigate('/inventory/billing')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg"
          >
            + Bill / Move to User
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Users Holding Stock</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{usersWithStockCount}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Products With Users</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{totalProductsHeld}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Spares With Users</div>
          <div className="text-2xl font-bold text-purple-700 mt-1">{totalSparesHeld}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total User Stock Units</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{totalProductsHeld + totalSparesHeld}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-4">
        <div className="w-64">
          <label className="text-xs font-medium text-slate-600 block mb-1">Filter by User</label>
          <SearchableSelect
            value={selectedUserId}
            onChange={e => setSelectedUserId(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">All Users</option>
            {users.map(u => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.username} · {u.userType})
              </option>
            ))}
          </SearchableSelect>
        </div>
        <div className="w-48">
          <label className="text-xs font-medium text-slate-600 block mb-1">Filter by Role</label>
          <SearchableSelect
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">All Roles</option>
            {USER_TYPES.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </SearchableSelect>
        </div>
        <div className="w-44">
          <label className="text-xs font-medium text-slate-600 block mb-1">Item Type</label>
          <SearchableSelect
            value={itemTypeFilter}
            onChange={e => setItemTypeFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">All Types</option>
            <option value="Product">Products</option>
            <option value="SparePart">Spare Parts</option>
          </SearchableSelect>
        </div>
        <div className="w-44">
          <label className="text-xs font-medium text-slate-600 block mb-1">Condition</label>
          <SearchableSelect
            value={conditionFilter}
            onChange={e => setConditionFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">All Conditions</option>
            <option value="Fresh">Fresh</option>
            <option value="Defective">Defective</option>
            <option value="Broken">Broken</option>
          </SearchableSelect>
        </div>
        <div className="flex-1 min-w-52">
          <label className="text-xs font-medium text-slate-600 block mb-1">Search</label>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="User name, item name, code..."
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
          />
        </div>
        {(selectedUserId || roleFilter || itemTypeFilter || search) && (
          <button
            type="button"
            onClick={() => { setSelectedUserId(''); setRoleFilter(''); setItemTypeFilter(''); setSearch('') }}
            className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Reset
          </button>
        )}
      </div>

      {/* User-Wise Summary Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-800 mb-3">
          User Stock Summary ({userSummaries.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2.5 px-3 text-xs">#</th>
                <th className="text-left py-2.5 px-3 text-xs">User</th>
                <th className="text-left py-2.5 px-3 text-xs">Role</th>
                <th className="text-right py-2.5 px-3 text-xs">SKUs</th>
                <th className="text-right py-2.5 px-3 text-xs">Products Qty</th>
                <th className="text-right py-2.5 px-3 text-xs">Spare Parts Qty</th>
                <th className="text-right py-2.5 px-3 text-xs">Total Units</th>
                <th className="text-right py-2.5 px-3 text-xs">Bills</th>
                <th className="text-center py-2.5 px-3 text-xs">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center py-6 text-slate-400">Loading users...</td></tr>
              ) : userSummaries.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-6 text-slate-400">No users match filters.</td></tr>
              ) : (
                userSummaries.map((u, idx) => (
                  <tr
                    key={u._id}
                    className={`border-b border-slate-100 hover:bg-slate-50 ${selectedUserId === u._id ? 'bg-blue-50/60' : ''}`}
                  >
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-800">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.username}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {u.userType}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{u.skuCount}</td>
                    <td className="py-2.5 px-3 text-right font-medium text-blue-700">{u.productQty}</td>
                    <td className="py-2.5 px-3 text-right font-medium text-purple-700">{u.spareQty}</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${u.totalQty > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                        {u.totalQty}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600">{u.billsCount}</td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(selectedUserId === u._id ? '' : u._id)}
                        className="text-blue-600 hover:underline text-xs font-medium"
                      >
                        {selectedUserId === u._id ? 'Show All' : 'Inspect Stock'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Stock Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-800">
            {selectedUserObj
              ? `Stock Details for ${selectedUserObj.name} (${selectedUserObj.username})`
              : 'Detailed User Stock Items'}{' '}
            ({filteredStock.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2.5 px-3 text-xs">#</th>
                <th className="text-left py-2.5 px-3 text-xs">User</th>
                <th className="text-left py-2.5 px-3 text-xs">Type</th>
                <th className="text-left py-2.5 px-3 text-xs">Condition</th>
                <th className="text-left py-2.5 px-3 text-xs">Item Name</th>
                <th className="text-left py-2.5 px-3 text-xs">Model / Code</th>
                <th className="text-left py-2.5 px-3 text-xs">Category</th>
                <th className="text-left py-2.5 px-3 text-xs">Product Group</th>
                <th className="text-right py-2.5 px-3 text-xs">Last Rate</th>
                <th className="text-right py-2.5 px-3 text-xs">Qty Held</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center py-6 text-slate-400">Loading stock...</td></tr>
              ) : filteredStock.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-6 text-slate-400">No user stock items found.</td></tr>
              ) : (
                filteredStock.map((row, idx) => (
                  <tr key={row._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-800">{row.ownerName}</div>
                      <div className="text-xs text-slate-500">{row.ownerUsername} · {row.ownerRole}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${row.itemType === 'Product' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                        {row.itemType === 'Product' ? 'Product' : 'Spare Part'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        (row.stockCondition || 'Fresh') === 'Defective' ? 'bg-amber-100 text-amber-800' :
                        (row.stockCondition || 'Fresh') === 'Broken' ? 'bg-red-100 text-red-700' :
                        'bg-emerald-100 text-emerald-800'
                      }`}>
                        {row.stockCondition || 'Fresh'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{row.itemName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.itemCode || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.category || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.productGroup || '—'}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">₹{Number(row.lastUnitPrice || 0).toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${Number(row.quantity) > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                        {row.quantity}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
