import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

const EMPTY_ROW = { itemType: 'Product', itemId: '', stockCondition: 'Fresh', quantity: 1, unitPrice: 0 }

export default function PurchaseEntry() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [spareParts, setSpareParts] = useState([])
  const [vendors, setVendors] = useState([])
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [supplierName, setSupplierName] = useState('')
  const [invoiceNo, setInvoiceNo] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [remarks, setRemarks] = useState('')
  const [rows, setRows] = useState([{ ...EMPTY_ROW }])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [prodList, spareList, purchaseList, userList] = await Promise.all([
        api.products.list(),
        api.spareParts.list(),
        api.inventory.listPurchases(),
        api.users.list().catch(() => []),
      ])
      setProducts(prodList)
      setSpareParts(spareList)
      setPurchases(purchaseList)
      setVendors(userList.filter(u => u.userType === 'Vendor' && u.status === 'Active'))
    } catch (err) {
      setError(err.message || 'Failed to load catalog data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const updateRow = (idx, patch) => {
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)))
  }

  const addRow = () => setRows(prev => [...prev, { ...EMPTY_ROW }])
  const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx))

  const grandTotal = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const validRows = rows.filter(r => r.itemId && Number(r.quantity) > 0)
    if (validRows.length === 0) {
      setError('Please select at least one Product or Spare Part with quantity > 0.')
      return
    }

    setSubmitting(true)
    try {
      const created = await api.inventory.createPurchase({
        supplierName,
        invoiceNo,
        purchaseDate,
        remarks,
        items: validRows.map(r => ({
          itemType: r.itemType,
          itemId: r.itemId,
          stockCondition: r.stockCondition || 'Fresh',
          quantity: Number(r.quantity),
          unitPrice: Number(r.unitPrice) || 0,
        })),
      })
      setSuccess(`Purchase ${created.purchaseNo} recorded! Central inventory stock has been increased.`)
      setSupplierName('')
      setInvoiceNo('')
      setRemarks('')
      setRows([{ ...EMPTY_ROW }])
      await loadAll()
    } catch (err) {
      setError(err.message || 'Failed to record purchase.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">Purchase Entry</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Purchase products &amp; spare parts into Central Inventory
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
            onClick={() => navigate('/inventory/billing')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg"
          >
            Bill / Move to User
          </button>
        </div>
      </div>

      {/* Purchase Form */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-4">Record New Purchase</h2>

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

        {!loading && products.length === 0 && spareParts.length === 0 && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-4 py-3 mb-4">
            No Products or Spare Parts found in catalog.{' '}
            <button type="button" onClick={() => navigate('/add-product')} className="underline font-semibold">
              Add a Product
            </button>{' '}
            or{' '}
            <button type="button" onClick={() => navigate('/add-spare-part')} className="underline font-semibold">
              Add a Spare Part
            </button>{' '}
            first.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">
                Vendor / Supplier <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                required
                value={supplierName}
                onChange={e => setSupplierName(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select Vendor</option>
                {vendors.map(v => (
                  <option key={v._id} value={v.name || v.username}>
                    {v.name}{v.username ? ` (${v.username})` : ''}
                  </option>
                ))}
              </SearchableSelect>
              {!loading && vendors.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/add-user')}
                  className="text-[11px] text-amber-700 underline text-left mt-0.5"
                >
                  No Vendors found — Add a Vendor user first
                </button>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Supplier Invoice No</label>
              <input
                type="text"
                value={invoiceNo}
                onChange={e => setInvoiceNo(e.target.value)}
                placeholder="INV-001"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Purchase Date</label>
              <input
                type="date"
                value={purchaseDate}
                onChange={e => setPurchaseDate(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={e => setRemarks(e.target.value)}
                placeholder="Optional notes"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">Purchase Items</span>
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
                    <th className="text-left py-2 px-3 text-xs">Product / Spare Part</th>
                    <th className="text-right py-2 px-3 text-xs w-28">Quantity</th>
                    <th className="text-right py-2 px-3 text-xs w-36">Unit Price (₹)</th>
                    <th className="text-right py-2 px-3 text-xs w-36">Total (₹)</th>
                    <th className="text-center py-2 px-3 text-xs w-20">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => {
                    const catalog = row.itemType === 'Product' ? products : spareParts
                    const lineTotal = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0)
                    return (
                      <tr key={idx} className="border-b border-slate-100">
                        <td className="py-2 px-3">
                          <SearchableSelect
                            value={row.itemType}
                            onChange={e => updateRow(idx, { itemType: e.target.value, itemId: '' })}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white w-full"
                          >
                            <option value="Product">Product</option>
                            <option value="SparePart">Spare Part</option>
                          </SearchableSelect>
                        </td>
                        <td className="py-2 px-3">
                          <SearchableSelect
                            value={row.stockCondition || 'Fresh'}
                            onChange={e => updateRow(idx, { stockCondition: e.target.value })}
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
                            onChange={e => updateRow(idx, { itemId: e.target.value })}
                            required
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white w-full min-w-56"
                          >
                            <option value="">
                              Select {row.itemType === 'Product' ? 'Product' : 'Spare Part'}
                            </option>
                            {catalog.map(item => (
                              <option key={item._id} value={item._id}>
                                {row.itemType === 'Product'
                                  ? `${item.productName}${item.modelNo ? ` (${item.modelNo})` : ''}`
                                  : `${item.sparePartName}${item.sparePartCode ? ` (${item.sparePartCode})` : ''}`}
                              </option>
                            ))}
                          </SearchableSelect>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="1"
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
              Grand Total: <span className="text-blue-700">₹{grandTotal.toFixed(2)}</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              style={{ background: '#0a2d5e' }}
              className="px-6 py-2.5 text-white font-medium rounded-lg text-sm disabled:opacity-60"
            >
              {submitting ? 'Saving Purchase...' : 'Submit Purchase & Add Stock'}
            </button>
          </div>
        </form>
      </div>

      {/* Purchase History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-800 mb-3">Purchase History ({purchases.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 px-3 text-xs">Purchase No</th>
                <th className="text-left py-2 px-3 text-xs">Date</th>
                <th className="text-left py-2 px-3 text-xs">Supplier</th>
                <th className="text-left py-2 px-3 text-xs">Invoice No</th>
                <th className="text-left py-2 px-3 text-xs">Items</th>
                <th className="text-right py-2 px-3 text-xs">Total Amount</th>
                <th className="text-left py-2 px-3 text-xs">Created By</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-6 text-slate-400">Loading...</td></tr>
              ) : purchases.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-6 text-slate-400">No purchases recorded yet.</td></tr>
              ) : (
                purchases.map(p => (
                  <tr key={p._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-blue-700">{p.purchaseNo}</td>
                    <td className="py-2.5 px-3 text-slate-600">{p.purchaseDate}</td>
                    <td className="py-2.5 px-3 text-slate-800">{p.supplierName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{p.invoiceNo || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {(p.items || []).map((it, i) => (
                        <div key={i} className="text-xs">
                          <span className="font-medium">{it.itemName}</span> ({it.itemType}) × {it.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                      ₹{Number(p.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{p.createdBy}</td>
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
