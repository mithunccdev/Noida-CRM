import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

export default function NewQuotation() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ dealerShop: '', customerName: '', mobile: '', address: '', remarks: '' })
  const [dealers, setDealers] = useState([])
  const [activeProducts, setActiveProducts] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      api.dealers.list().catch(() => []),
      api.products.list().catch(() => []),
    ]).then(([dealerList, productList]) => {
      setDealers(dealerList)
      setActiveProducts(productList.filter(p => p.quotationActive))
    })
  }, [])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const addProductRow = () => {
    setRows(prev => [...prev, { productId: '', product: '', qty: 1, price: 0, total: 0 }])
  }

  const removeRow = (idx) => {
    setRows(prev => prev.filter((_, i) => i !== idx))
  }

  const handleProductChange = (idx, productId) => {
    const found = activeProducts.find(p => p._id === productId)
    const price = found ? Number(found.quotationPrice) || 0 : 0
    setRows(prev =>
      prev.map((r, i) => {
        if (i !== idx) return r
        const qty = Number(r.qty) || 1
        return {
          ...r,
          productId,
          product: found ? `${found.productName}${found.modelNo ? ` (${found.modelNo})` : ''}` : '',
          price,
          total: qty * price,
        }
      })
    )
  }

  const updateRowField = (idx, key, val) => {
    setRows(prev =>
      prev.map((r, i) => {
        if (i !== idx) return r
        const next = { ...r, [key]: val }
        const qty = Number(next.qty) || 0
        const price = Number(next.price) || 0
        next.total = qty * price
        return next
      })
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.quotations.create({
        ...form,
        products: rows
          .filter(r => r.productId)
          .map(({ product, qty, price, total }) => ({
            product,
            qty: Number(qty) || 1,
            price: Number(price) || 0,
            total: Number(total) || 0,
          })),
      })
      alert('Quotation created successfully!')
      navigate('/all-quotation-list')
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Quotation</h1>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6">New Quotation</h2>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Dealer Shop <span className="text-red-500">*</span></label>
              <SearchableSelect required value={form.dealerShop} onChange={set('dealerShop')}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {dealers.map(d => (
                  <option key={d._id} value={d.shopName}>{d.shopName}</option>
                ))}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Customer Name <span className="text-red-500">*</span></label>
              <input type="text" required value={form.customerName} onChange={set('customerName')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Mobile <span className="text-red-500">*</span></label>
              <input type="text" required value={form.mobile} onChange={set('mobile')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>
          <div className="mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Address</label>
              <input type="text" value={form.address} onChange={set('address')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-medium text-gray-700">
                Products <span className="text-xs text-gray-400">({activeProducts.length} active for quotation)</span>
              </h3>
              <button type="button" onClick={addProductRow} className="px-3 py-1 text-sm text-white rounded" style={{ background: '#00897B' }}>
                + Add Product
              </button>
            </div>
            <table className="w-full text-sm border border-gray-200 rounded">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-2 px-3 text-gray-600">#</th>
                  <th className="text-left py-2 px-3 text-gray-600">Product</th>
                  <th className="text-left py-2 px-3 text-gray-600 w-24">Qty</th>
                  <th className="text-left py-2 px-3 text-gray-600 w-32">Price</th>
                  <th className="text-left py-2 px-3 text-gray-600 w-32">Total</th>
                  <th className="text-left py-2 px-3 text-gray-600 w-20">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-6 text-gray-400">No products added</td></tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={idx} className="border-t border-gray-100">
                      <td className="py-2 px-3 text-gray-500">{idx + 1}</td>
                      <td className="py-2 px-3">
                        <SearchableSelect
                          value={row.productId}
                          onChange={e => handleProductChange(idx, e.target.value)}
                          className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white w-full"
                        >
                          <option value="">Select Active Quotation Product</option>
                          {activeProducts.map(p => (
                            <option key={p._id} value={p._id}>
                              {p.productName}{p.modelNo ? ` (${p.modelNo})` : ''}
                            </option>
                          ))}
                        </SearchableSelect>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="1"
                          value={row.qty}
                          onChange={e => updateRowField(idx, 'qty', e.target.value)}
                          className="border border-gray-300 rounded px-2 py-1.5 text-sm w-full bg-white"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.price}
                          onChange={e => updateRowField(idx, 'price', e.target.value)}
                          className="border border-gray-300 rounded px-2 py-1.5 text-sm w-full bg-white"
                        />
                      </td>
                      <td className="py-2 px-3 font-semibold text-gray-700">
                        ₹{Number(row.total || 0).toFixed(2)}
                      </td>
                      <td className="py-2 px-3">
                        <button type="button" onClick={() => removeRow(idx)} className="text-red-600 hover:underline text-xs font-medium">
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={loading} className="px-8 py-2 text-white font-medium rounded text-sm disabled:opacity-50" style={{ background: '#0a2d5e' }}>
              {loading ? 'Saving...' : 'SUBMIT'}
            </button>
            <button type="button" onClick={() => navigate('/all-quotation-list')} className="px-6 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
