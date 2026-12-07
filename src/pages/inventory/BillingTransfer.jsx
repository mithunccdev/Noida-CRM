import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

const EMPTY_ROW = { itemType: 'Product', itemId: '', stockCondition: 'Fresh', quantity: 1, unitPrice: 0 }

export default function BillingTransfer() {
  const navigate = useNavigate()
  const [centralStock, setCentralStock] = useState([])
  const [users, setUsers] = useState([])
  const [dealers, setDealers] = useState([])
  const [billings, setBillings] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedBill, setSelectedBill] = useState(null)

  const [billedToType, setBilledToType] = useState('user')
  const [billedToUserId, setBilledToUserId] = useState('')
  const [billDate, setBillDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [remarks, setRemarks] = useState('')
  const [rows, setRows] = useState([{ ...EMPTY_ROW }])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [stockData, usersData, dealerList, billList] = await Promise.all([
        api.inventory.list('CENTRAL'),
        api.users.list(),
        api.dealers.list(),
        api.inventory.listBillings(),
      ])
      setCentralStock(stockData.filter(s => (Number(s.quantity) || 0) > 0))
      setUsers(usersData.filter(u => u.status === 'Active'))
      setDealers(dealerList)
      setBillings(billList)
    } catch (err) {
      setError(err.message || 'Failed to load billing data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const stockMap = useMemo(() => {
    const map = new Map()
    for (const s of centralStock) {
      map.set(`${s.itemType}:${s.itemId}:${s.stockCondition || 'Fresh'}`, s)
    }
    return map
  }, [centralStock])

  const updateRow = (idx, patch) => {
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)))
  }

  const handleItemSelect = (idx, itemType, stockCondition, itemId) => {
    const stockItem = stockMap.get(`${itemType}:${itemId}:${stockCondition || 'Fresh'}`)
    updateRow(idx, {
      itemId,
      unitPrice: stockItem ? Number(stockItem.lastUnitPrice) || 0 : 0,
    })
  }

  const addRow = () => setRows(prev => [...prev, { ...EMPTY_ROW }])
  const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx))

  const grandTotal = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!billedToUserId) {
      setError(billedToType === 'dealer' ? 'Please select a dealer shop to bill.' : 'Please select a user or distributor to bill.')
      return
    }
    const validRows = rows.filter(r => r.itemId && Number(r.quantity) > 0)
    if (validRows.length === 0) {
      setError('Please select at least one Product or Spare Part with quantity > 0.')
      return
    }

    setSubmitting(true)
    try {
      const created = await api.inventory.createBilling({
        billedToType,
        billedToUserId,
        billDate,
        remarks,
        items: validRows.map(r => ({
          itemType: r.itemType,
          itemId: r.itemId,
          stockCondition: r.stockCondition || 'Fresh',
          quantity: Number(r.quantity),
          unitPrice: Number(r.unitPrice) || 0,
        })),
      })
      setSuccess(`Bill ${created.billNo} created! Stock moved from Central Inventory to ${created.billedToName}.`)
      setBilledToUserId('')
      setRemarks('')
      setRows([{ ...EMPTY_ROW }])
      setSelectedBill(created)
      await loadAll()
    } catch (err) {
      setError(err.message || 'Billing failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">Billing &amp; Stock Transfer</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dispatch &amp; bill products or spare parts from Central Inventory to a Dealer, Distributor, or Staff User
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/inventory')}
            className="px-4 py-2 border border-slate-300 bg-white text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
          >
            View Stock
          </button>
          <button
            onClick={() => navigate('/inventory/purchase')}
            style={{ background: '#0a2d5e' }}
            className="px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90"
          >
            + Purchase Entry
          </button>
        </div>
      </div>

      {/* Billing Form */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-4">Create New Bill / Transfer</h2>

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg px-4 py-3 mb-4">
            {success}
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        {!loading && centralStock.length === 0 && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-4 py-3 mb-4">
            No stock available in Central Warehouse.{' '}
            <button type="button" onClick={() => navigate('/inventory/purchase')} className="underline font-semibold">
              Record a Purchase Entry first
            </button>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">
                Dispatch / Bill To <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                value={billedToType}
                onChange={e => { setBilledToType(e.target.value); setBilledToUserId('') }}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="user">Distributor / Staff User</option>
                <option value="dealer">Dealer Shop</option>
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">
                {billedToType === 'dealer' ? 'Dealer Shop' : 'User / Distributor'} <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                required
                value={billedToUserId}
                onChange={e => setBilledToUserId(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">{billedToType === 'dealer' ? 'Select Dealer Shop' : 'Select User / Distributor'}</option>
                {billedToType === 'dealer'
                  ? dealers.map(d => (
                      <option key={d._id} value={d._id}>
                        {d.shopName}{d.city ? ` (${d.city})` : ''}
                      </option>
                    ))
                  : users.map(u => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.username} · {u.userType})
                      </option>
                    ))}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Bill Date</label>
              <input
                type="date"
                value={billDate}
                onChange={e => setBillDate(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={e => setRemarks(e.target.value)}
                placeholder="Optional dispatch / bill notes"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">Items to Bill</span>
              <button
                type="button"
                onClick={addRow}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg"
              >
                + Add Item Row
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50">
                    <th className="text-left py-2 px-3 text-xs">Item Type</th>
                    <th className="text-left py-2 px-3 text-xs">Condition</th>
                    <th className="text-left py-2 px-3 text-xs">Available Central Item</th>
                    <th className="text-center py-2 px-3 text-xs w-28">Available</th>
                    <th className="text-right py-2 px-3 text-xs w-28">Bill Qty</th>
                    <th className="text-right py-2 px-3 text-xs w-36">Rate (₹)</th>
                    <th className="text-right py-2 px-3 text-xs w-36">Total (₹)</th>
                    <th className="text-center py-2 px-3 text-xs w-20">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => {
                    const cond = row.stockCondition || 'Fresh'
                    const options = centralStock.filter(s => s.itemType === row.itemType && (s.stockCondition || 'Fresh') === cond)
                    const selectedStock = stockMap.get(`${row.itemType}:${row.itemId}:${cond}`)
                    const available = Number(selectedStock?.quantity) || 0
                    const lineTotal = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0)

                    return (
                      <tr key={idx} className="border-b border-slate-100">
                        <td className="py-2 px-3">
                          <SearchableSelect
                            value={row.itemType}
                            onChange={e => updateRow(idx, { itemType: e.target.value, itemId: '', unitPrice: 0 })}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white w-full"
                          >
                            <option value="Product">Product</option>
                            <option value="SparePart">Spare Part</option>
                          </SearchableSelect>
                        </td>
                        <td className="py-2 px-3">
                          <SearchableSelect
                            value={cond}
                            onChange={e => updateRow(idx, { stockCondition: e.target.value, itemId: '', unitPrice: 0 })}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white w-full"
                          >
                            <option value="Fresh">Fresh</option>
                            <option value="Defective">Defective</option>
                            <option value="Broken">Broken</option>
                          </SearchableSelect>
                        </td>
                        <td className="py-2 px-3">
                          <SearchableSelect
                            value={row.itemId}
                            onChange={e => handleItemSelect(idx, row.itemType, cond, e.target.value)}
                            required
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white w-full min-w-56"
                          >
                            <option value="">
                              Select {row.itemType === 'Product' ? 'Product' : 'Spare Part'}
                            </option>
                            {options.map(item => (
                              <option key={item.itemId} value={item.itemId}>
                                {item.itemName}{item.itemCode ? ` (${item.itemCode})` : ''} — Avail: {item.quantity}
                              </option>
                            ))}
                          </SearchableSelect>
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                            {selectedStock ? available : '—'}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="1"
                            max={selectedStock ? available : undefined}
                            required
                            value={row.quantity}
                            onChange={e => updateRow(idx, { quantity: e.target.value })}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm text-right w-full bg-white"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={row.unitPrice}
                            onChange={e => updateRow(idx, { unitPrice: e.target.value })}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm text-right w-full bg-white"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-semibold text-slate-700">
                          ₹{lineTotal.toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {rows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeRow(idx)}
                              className="text-red-600 hover:underline text-xs font-medium"
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-base font-semibold text-slate-800">
              Bill Total: <span className="text-emerald-700">₹{grandTotal.toFixed(2)}</span>
            </div>
            <button
              type="submit"
              disabled={submitting || centralStock.length === 0}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm disabled:opacity-60"
            >
              {submitting ? 'Generating Bill...' : 'Generate Bill & Move Stock'}
            </button>
          </div>
        </form>
      </div>

      {/* Billing History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-800 mb-3">Billing History ({billings.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 px-3 text-xs">Bill No</th>
                <th className="text-left py-2 px-3 text-xs">Date</th>
                <th className="text-left py-2 px-3 text-xs">Billed To User</th>
                <th className="text-left py-2 px-3 text-xs">Items</th>
                <th className="text-right py-2 px-3 text-xs">Total Amount</th>
                <th className="text-left py-2 px-3 text-xs">Billed By</th>
                <th className="text-center py-2 px-3 text-xs">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-6 text-slate-400">Loading...</td></tr>
              ) : billings.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-6 text-slate-400">No bills created yet.</td></tr>
              ) : (
                billings.map(b => (
                  <tr key={b._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-emerald-700">{b.billNo}</td>
                    <td className="py-2.5 px-3 text-slate-600">{b.billDate}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-800">{b.billedToName}</div>
                      <div className="text-xs text-slate-500">{b.billedToUsername} · {b.billedToUserType}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {(b.items || []).map((it, i) => (
                        <div key={i} className="text-xs">
                          <span className="font-medium">{it.itemName}</span> ({it.itemType}) × {it.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                      ₹{Number(b.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{b.createdBy}</td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedBill(b)}
                        className="text-blue-600 hover:underline text-xs font-medium"
                      >
                        View Bill
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bill Preview Modal */}
      {selectedBill && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedBill(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-200 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">KEROVIT CRM — Stock Bill</h3>
                <p className="text-xs text-slate-500">Bill No: {selectedBill.billNo} · Date: {selectedBill.billDate}</p>
              </div>
              <button onClick={() => setSelectedBill(null)} className="text-slate-400 hover:text-slate-700 text-lg font-bold">×</button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm mb-4 bg-slate-50 p-3 rounded-lg">
              <div>
                <div className="text-xs text-slate-500">Billed To</div>
                <div className="font-semibold text-slate-800">{selectedBill.billedToName}</div>
                <div className="text-xs text-slate-600">{selectedBill.billedToUsername} ({selectedBill.billedToUserType})</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Issued By</div>
                <div className="font-semibold text-slate-800">{selectedBill.createdBy}</div>
                {selectedBill.remarks && <div className="text-xs text-slate-600">{selectedBill.remarks}</div>}
              </div>
            </div>

            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2 text-xs">Item</th>
                  <th className="text-left py-2 text-xs">Type</th>
                  <th className="text-right py-2 text-xs">Qty</th>
                  <th className="text-right py-2 text-xs">Rate</th>
                  <th className="text-right py-2 text-xs">Total</th>
                </tr>
              </thead>
              <tbody>
                {(selectedBill.items || []).map((it, idx) => (
                  <tr key={idx} className="border-b border-slate-100">
                    <td className="py-2 font-medium text-slate-800">{it.itemName}</td>
                    <td className="py-2 text-slate-600">{it.itemType}</td>
                    <td className="py-2 text-right">{it.quantity}</td>
                    <td className="py-2 text-right">₹{Number(it.unitPrice || 0).toFixed(2)}</td>
                    <td className="py-2 text-right font-semibold">₹{Number(it.total || 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <div className="text-base font-bold text-slate-800">
                Total: ₹{Number(selectedBill.totalAmount || 0).toFixed(2)}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-1.5 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50"
                >
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBill(null)}
                  style={{ background: '#0a2d5e' }}
                  className="px-4 py-1.5 text-white rounded-lg text-sm font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
