import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'
import { useDealers } from '../../hooks/useDealers'

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1',
  'Uttarakhand','West Bengal','Arunachal Pradesh','Meghalaya','Nagaland','Rest of Maharashtra',
  'Uttar Pradesh West','Uttar Pradesh East 2','Nepal','Manipur','Mizoram','Pondicherry','Sikkim','Tripura']

const ROW_TEMPLATE = {
  category: '',
  productGroup: '',
  productModelNo: '',
  productName: '',
  product: '',
  defectCode: '',
  manufacturingDate: '',
  quantity: '',
  linkFolder: '',
  remark: '',
}

const BLANK_FORM = { complaintNo: '', contactNo: '', customerName: '', address: '', state: '', dispatchTo: 'dealer', dealer: '', distributorName: '', dealerAddress: '', technician: '' }

export default function ReplacementTracker() {
  const navigate = useNavigate()
  const { categories, allProducts, getGroups, getProducts } = useProductData()
  const { dealers } = useDealers()
  const [form, setForm] = useState(BLANK_FORM)
  const [rows, setRows] = useState([ROW_TEMPLATE])
  const [loading, setLoading] = useState(false)
  const [technicians, setTechnicians] = useState([])
  const [distributors, setDistributors] = useState([])
  const [pendingRequests, setPendingRequests] = useState([])
  const [editingId, setEditingId] = useState('')
  const [showForm, setShowForm] = useState(false)

  const loadPendingRequests = () => {
    api.replacementTracker.list()
      .then(list => setPendingRequests(list.filter(item => item.status === 'Requested')))
      .catch(console.error)
  }

  useEffect(() => {
    api.users.list()
      .then(users => {
        setTechnicians(users.filter(u => u.userType === 'Technician'))
        setDistributors(users.filter(u => u.userType === 'Distributor'))
      })
      .catch(console.error)
    loadPendingRequests()
  }, [])

  const startReview = (reqItem) => {
    const matchedDealer = dealers.find(d => d.shopName === reqItem.dealer)
    setEditingId(reqItem._id)
    setForm({
      complaintNo: reqItem.complaintNo || '',
      contactNo: reqItem.contactNo || '',
      customerName: reqItem.customerName || '',
      address: reqItem.address || '',
      state: reqItem.state || '',
      dispatchTo: reqItem.dispatchTo || 'dealer',
      dealer: reqItem.dealer || '',
      distributorName: reqItem.distributorName || '',
      dealerAddress: reqItem.dealerAddress || matchedDealer?.address || '',
      technician: reqItem.technician || '',
    })
    const mappedRows = Array.isArray(reqItem.rows) && reqItem.rows.length > 0
      ? reqItem.rows.map(r => {
          const matchedProd = allProducts.find(p =>
            (r.productModelNo && p.modelNo === r.productModelNo) ||
            (r.product && (p.modelNo === r.product || p.productName === r.product))
          )
          return {
            ...ROW_TEMPLATE,
            ...r,
            productModelNo: r.productModelNo || matchedProd?.modelNo || '',
            productName: r.productName || matchedProd?.productName || r.product || '',
            product: matchedProd?.productName || r.product || '',
          }
        })
      : [{ ...ROW_TEMPLATE }]
    setRows(mappedRows)
    setShowForm(true)
  }

  const cancelReview = () => {
    setEditingId('')
    setForm(BLANK_FORM)
    setRows([{ ...ROW_TEMPLATE }])
    setShowForm(false)
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const addRow = () => setRows(r => [...r, ROW_TEMPLATE])
  const removeRow = (i) => setRows(r => r.filter((_, j) => j !== i))
  const setRow = (i, k, v) => setRows(r => r.map((row, j) => j === i ? { ...row, [k]: v } : row))

  const handleSubmit = async () => {
    if (!form.complaintNo || !form.contactNo || !form.customerName) {
      alert('Please fill all required fields'); return
    }
    const validRows = rows.filter(r => r.product)
    if (validRows.length === 0) {
      alert('Please add at least one replacement product.'); return
    }
    setLoading(true)
    try {
      const existingAll = await api.replacementTracker.list().catch(() => [])
      const existingCount = existingAll.filter(x => x.complaintNo === form.complaintNo && x._id !== editingId && x.status !== 'Requested').length
      const submittedAt = new Date().toISOString()

      for (let idx = 0; idx < validRows.length; idx++) {
        const seq = existingCount + idx + 1
        const payload = {
          ...form,
          requestSeq: seq,
          requestNo: `${form.complaintNo}-${seq}`,
          rows: [validRows[idx]],
          status: 'Pending Approval',
          submittedAt,
        }
        if (idx === 0 && editingId) {
          await api.replacementTracker.update(editingId, payload)
        } else {
          await api.replacementTracker.create(payload)
        }
      }
      alert(
        validRows.length > 1
          ? `${validRows.length} Replacement Requests (${form.complaintNo}-1 to -${existingCount + validRows.length}) submitted to RP Approval!`
          : 'Replacement Request submitted to RP Approval!'
      )
      cancelReview()
      loadPendingRequests()
      navigate('/all-tracker-replacement/1')
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg text-blue-800 font-semibold">Replacement Request</h1>
        {!showForm ? (
          <button
            type="button"
            onClick={() => { setEditingId(''); setForm(BLANK_FORM); setRows([{ ...ROW_TEMPLATE }]); setShowForm(true) }}
            style={{ background: '#0a2d5e' }}
            className="px-4 py-1.5 text-white text-xs font-medium rounded hover:opacity-90"
          >
            + Create Manual Request
          </button>
        ) : (
          <button
            type="button"
            onClick={cancelReview}
            className="px-3 py-1.5 border border-gray-300 bg-white rounded text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            &larr; Back to Pending Requests
          </button>
        )}
      </div>

      {!showForm && (
        <div className="bg-white rounded shadow p-5 mb-5 border-l-4 border-blue-600">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-800">
              Pending Complaint Requests ({pendingRequests.length}) — Review &amp; Add Products
            </h2>
          </div>
          {pendingRequests.length === 0 ? (
            <div className="text-sm text-gray-500 py-6 text-center">
              No pending complaint requests right now. Click <strong>+ Create Manual Request</strong> to create one manually.
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs text-gray-500">
                  <th className="py-2 px-3">#</th>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Complaint No</th>
                  <th className="py-2 px-3">Customer</th>
                  <th className="py-2 px-3">Contact</th>
                  <th className="py-2 px-3">Dealer / Distributor</th>
                  <th className="py-2 px-3">Technician</th>
                  <th className="py-2 px-3">State</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.map((reqItem, idx) => (
                  <tr key={reqItem._id} className={`border-b border-gray-100 ${editingId === reqItem._id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}>
                    <td className="py-2 px-3 text-gray-500">{idx + 1}</td>
                    <td className="py-2 px-3 text-xs text-gray-600 whitespace-nowrap">{reqItem.createdAt ? new Date(reqItem.createdAt).toLocaleString() : ''}</td>
                    <td className="py-2 px-3 font-medium text-blue-600">{reqItem.complaintNo}</td>
                    <td className="py-2 px-3">{reqItem.customerName}</td>
                    <td className="py-2 px-3">{reqItem.contactNo}</td>
                    <td className="py-2 px-3">{reqItem.dealer}</td>
                    <td className="py-2 px-3">{reqItem.technician}</td>
                    <td className="py-2 px-3">{reqItem.state}</td>
                    <td className="py-2 px-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">Requested</span>
                    </td>
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => startReview(reqItem)}
                        className="px-3 py-1 rounded text-xs font-medium text-white bg-blue-700 hover:bg-blue-800"
                      >
                        {editingId === reqItem._id ? 'Reviewing' : 'Review & Fill'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {showForm && (
      <div className="bg-white rounded shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-base font-semibold text-gray-700">
              {editingId ? `Review Complaint Request (${form.complaintNo})` : 'Create Replacement Request'}
            </h2>
            {editingId && (
              <p className="text-xs text-blue-700 mt-0.5">
                Complaint details are prefilled below. Please fill the pending Replacement Product details and click Submit.
              </p>
            )}
          </div>
          {editingId && (
            <button type="button" onClick={cancelReview} className="px-3 py-1 border border-gray-300 rounded text-xs text-gray-600 hover:bg-gray-50">
              Cancel Review
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Complaint Number <span className="text-red-500">*</span></label>
            <input value={form.complaintNo} onChange={e => set('complaintNo', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Contact Number <span className="text-red-500">*</span></label>
            <input value={form.contactNo} onChange={e => set('contactNo', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Customer Name <span className="text-red-500">*</span></label>
            <input value={form.customerName} onChange={e => set('customerName', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Address <span className="text-red-500">*</span></label>
            <input value={form.address} onChange={e => set('address', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">State <span className="text-red-500">*</span></label>
            <SearchableSelect value={form.state} onChange={e => set('state', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {STATES.map(s => <option key={s}>{s}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Dispatch To</label>
            <SearchableSelect
              value={form.dispatchTo}
              onChange={e => setForm(f => ({ ...f, dispatchTo: e.target.value, dealer: '', distributorName: '', dealerAddress: '' }))}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
            >
              <option value="dealer">Dealer</option>
              <option value="distributor">Distributor</option>
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">
              {form.dispatchTo === 'distributor' ? 'Distributor Name' : 'Office/Dealer name'} <span className="text-red-500">*</span>
            </label>
            <SearchableSelect
              value={form.dealer}
              onChange={e => {
                const val = e.target.value
                if (form.dispatchTo === 'distributor') {
                  const dist = distributors.find(u => u.name === val)
                  setForm(f => ({ ...f, dealer: val, distributorName: val, dealerAddress: dist?.address || f.dealerAddress }))
                } else {
                  const dlr = dealers.find(d => d.shopName === val)
                  setForm(f => ({ ...f, dealer: val, distributorName: '', dealerAddress: dlr?.address || f.dealerAddress }))
                }
              }}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
            >
              <option value="">Select</option>
              {form.dispatchTo !== 'distributor' && form.dealer && !dealers.some(d => d.shopName === form.dealer) && (
                <option value={form.dealer}>{form.dealer}</option>
              )}
              {form.dispatchTo === 'distributor'
                ? distributors.map(u => <option key={u._id} value={u.name}>{u.name}{u.city ? ` (${u.city})` : ''}</option>)
                : dealers.map(d => <option key={d._id} value={d.shopName}>{d.shopName}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Office/Dealer Address <span className="text-red-500">*</span></label>
            <input value={form.dealerAddress} onChange={e => set('dealerAddress', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Technician Name <span className="text-red-500">*</span></label>
            <SearchableSelect value={form.technician} onChange={e => set('technician', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {form.technician && !technicians.filter(t => !form.state || t.state === form.state).some(t => t.name === form.technician) && (
                <option value={form.technician}>{form.technician}</option>
              )}
              {technicians
                .filter(t => !form.state || t.state === form.state)
                .map(t => <option key={t._id} value={t.name}>{t.name}</option>)}
            </SearchableSelect>
          </div>
        </div>

        <div className="overflow-x-auto mb-6">
          <table className="w-full text-sm border border-gray-200 rounded">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 whitespace-nowrap">Product Category *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 whitespace-nowrap">Product Group *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 whitespace-nowrap">Product Model No / SKU *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 whitespace-nowrap">Product Name *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 whitespace-nowrap">Defect Code *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 whitespace-nowrap">Manufacturing Date *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Quantity *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 whitespace-nowrap">Link Folder *</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 min-w-[200px]">Remark *</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-gray-200">
                  <td className="px-3 py-2">
                    <SearchableSelect value={row.category} onChange={e => setRows(r => r.map((item, j) => j === i ? { ...item, category: e.target.value, productGroup: '', productModelNo: '', productName: '', product: '' } : item))}
                      className="border border-gray-300 rounded px-2 py-1 text-sm w-full bg-white">
                      <option value="">Select</option>
                      {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                    </SearchableSelect>
                  </td>
                  <td className="px-3 py-2">
                    <SearchableSelect value={row.productGroup} onChange={e => setRows(r => r.map((item, j) => j === i ? { ...item, productGroup: e.target.value, productModelNo: '', productName: '', product: '' } : item))}
                      disabled={!row.category}
                      className={`border border-gray-300 rounded px-2 py-1 text-sm w-full bg-white ${!row.category ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      <option value="">{row.category ? 'Select' : '— Select category first —'}</option>
                      {getGroups(row.category).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
                    </SearchableSelect>
                  </td>
                  <td className="px-3 py-2 min-w-[160px]">
                    <SearchableSelect
                      value={row.productModelNo || ''}
                      onChange={e => {
                        const sku = e.target.value
                        const prod = getProducts(row.category, row.productGroup).find(p => (p.modelNo || p.productName) === sku)
                        const pName = prod?.productName || ''
                        setRows(r => r.map((item, j) => j === i ? {
                          ...item,
                          productModelNo: sku,
                          productName: pName,
                          product: pName,
                        } : item))
                      }}
                      disabled={!row.productGroup}
                      className={`border border-gray-300 rounded px-2 py-1 text-sm w-full bg-white ${!row.productGroup ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      <option value="">{row.productGroup ? 'Select Model No / SKU' : '— Select group first —'}</option>
                      {getProducts(row.category, row.productGroup).map(p => (
                        <option key={p._id} value={p.modelNo || p.productName}>{p.modelNo || p.productName}</option>
                      ))}
                    </SearchableSelect>
                  </td>
                  <td className="px-3 py-2 min-w-[180px]">
                    <input
                      type="text"
                      readOnly
                      value={row.productName || row.product || ''}
                      placeholder="Auto-filled from SKU"
                      className="border border-gray-200 rounded px-2 py-1 text-sm w-full bg-gray-100 text-gray-700 cursor-not-allowed"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input type="text" value={row.defectCode} onChange={e => setRow(i, 'defectCode', e.target.value)} placeholder="Defect details..."
                      className="border border-gray-300 rounded px-2 py-1 text-sm w-full bg-white focus:outline-none focus:border-blue-500" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="date" value={row.manufacturingDate} onChange={e => setRow(i, 'manufacturingDate', e.target.value)}
                      className="border border-gray-300 rounded px-2 py-1 text-sm w-full bg-white" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" value={row.quantity} onChange={e => setRow(i, 'quantity', e.target.value)}
                      className="border border-gray-300 rounded px-2 py-1 text-sm w-24" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="text" value={row.linkFolder} onChange={e => setRow(i, 'linkFolder', e.target.value)}
                      className="border border-gray-300 rounded px-2 py-1 text-sm w-full bg-white" />
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex flex-col gap-1 w-full max-w-[200px]">
                      <input value={row.remark} maxLength={80} onChange={e => setRow(i, 'remark', e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:border-blue-500 bg-white" />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <button onClick={addRow} style={{ background: '#003253' }} className="text-white text-xs px-3 py-1.5 rounded">Add</button>
                      {rows.length > 1 && (
                        <button onClick={() => removeRow(i)} className="bg-red-600 text-white text-xs px-3 py-1.5 rounded">Remove</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button onClick={handleSubmit} disabled={loading} style={{ background: '#0a2d5e' }}
          className="px-8 py-2 text-white font-medium rounded text-sm disabled:opacity-50">
          {loading ? 'Saving...' : 'SUBMIT'}
        </button>
      </div>
      )}
    </div>
  )
}
