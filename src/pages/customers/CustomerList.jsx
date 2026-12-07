import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import BulkUploadUI from '../../components/BulkUploadUI'
import SearchableSelect from '../../components/SearchableSelect'

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1',
  'Uttarakhand','West Bengal','Arunachal Pradesh','Bhutan','Meghalaya','Nagaland',
  'Rest of Maharashtra','Uttar Pradesh West','Uttar Pradesh East 2','Nepal',
  'Manipur','Mizoram','Pondicherry','Sikkim','Tripura']

const EMPTY_FORM = {
  registeredNumber: '',
  alternateNumber: '',
  name: '',
  email: '',
  address: '',
  pin: '',
  city: '',
  district: '',
  state: '',
  landmark: '',
}

export default function CustomerList() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState([])
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  // Add / Edit modal
  const [showFormModal, setShowFormModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // View Details modal
  const [viewingCustomer, setViewingCustomer] = useState(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const [custData, compData] = await Promise.all([
        api.customers.list(),
        api.complaints.list().catch(() => []),
      ])
      setCustomers(custData)
      setComplaints(compData)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Auto-fill city/district/state from 6-digit PIN
  useEffect(() => {
    if (showFormModal && form.pin && form.pin.length === 6) {
      api.pincode.getDetails(form.pin).then(res => {
        setForm(f => ({
          ...f,
          city: res.city || f.city,
          district: res.district || f.district,
          state: res.state || f.state,
        }))
      }).catch(() => {})
    }
  }, [form.pin, showFormModal])

  const openAddModal = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setShowFormModal(true)
  }

  const openEditModal = (c) => {
    setEditingId(c._id)
    setForm({
      registeredNumber: c.registeredNumber || '',
      alternateNumber: c.alternateNumber || '',
      name: c.name || '',
      email: c.email || '',
      address: c.address || '',
      pin: c.pin || '',
      city: c.city || '',
      district: c.district || '',
      state: c.state || '',
      landmark: c.landmark || '',
    })
    setFormError('')
    setShowFormModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setFormError('')
    const digits = String(form.registeredNumber || '').replace(/\D/g, '')
    if (!/^\d{10}$/.test(digits)) {
      setFormError('Registered mobile number must be exactly 10 digits.')
      return
    }
    if (!form.name.trim()) {
      setFormError('Customer name is required.')
      return
    }

    setSaving(true)
    try {
      const payload = { ...form, registeredNumber: digits, name: form.name.trim() }
      if (editingId) {
        await api.customers.update(editingId, payload)
      } else {
        await api.customers.create(payload)
      }
      setShowFormModal(false)
      await loadData()
    } catch (err) {
      setFormError(err.message || 'Failed to save customer.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete customer "${c.name || c.registeredNumber}" (${c.customerCode})?`)) return
    try {
      await api.customers.delete(c._id)
      setCustomers(prev => prev.filter(x => x._id !== c._id))
    } catch (err) {
      alert(err.message || 'Failed to delete customer')
    }
  }

  const filtered = customers.filter(c => {
    const q = searchTerm.toLowerCase()
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.registeredNumber || '').includes(searchTerm) ||
      (c.customerCode || '').toLowerCase().includes(q) ||
      (c.city || '').toLowerCase().includes(q) ||
      (c.state || '').toLowerCase().includes(q)
    )
  })

  const totalPages = Math.ceil(filtered.length / pageSize) || 1
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const customerComplaints = viewingCustomer
    ? complaints.filter(comp => comp.registeredNumber === viewingCustomer.registeredNumber)
    : []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">Customer Details</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Unique Customer IDs auto-generated &amp; synced with 10-digit registered mobile numbers from New Complaints
          </p>
        </div>
        <button
          onClick={openAddModal}
          style={{ background: '#0a2d5e' }}
          className="px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90"
        >
          + Add Customer
        </button>
      </div>

      <BulkUploadUI
        type="customers"
        fields={['registeredNumber', 'name', 'email', 'address', 'pin', 'city', 'district', 'state', 'landmark']}
        onComplete={loadData}
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-sm font-semibold text-slate-800">
            Registered Customers : {filtered.length}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            Show
            <SearchableSelect
              value={pageSize}
              onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1) }}
              className="border border-slate-300 rounded-lg px-2 py-1 text-sm bg-white"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </SearchableSelect>
            Rows
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            Search:
            <input
              type="text"
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1) }}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white w-56"
              placeholder="Name, 10-digit Mobile, ID..."
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-b border-slate-200 bg-slate-50 text-left">
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs w-12">#</th>
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs">Customer ID</th>
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs">Registered Mobile</th>
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs">Name</th>
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs">City / State</th>
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs">PIN</th>
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs">Email</th>
                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-6 text-slate-400">Loading customers...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-6 text-slate-400">No customers found</td></tr>
              ) : (
                paginated.map((c, idx) => (
                  <tr key={c._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-slate-500">{(currentPage - 1) * pageSize + idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold text-xs">
                        {c.customerCode || '—'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{c.registeredNumber}</td>
                    <td className="px-3 py-2.5 text-slate-800 font-medium">{c.name}</td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {[c.city, c.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{c.pin || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-600">{c.email || '—'}</td>
                    <td className="px-3 py-2.5 text-center">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setViewingCustomer(c)}
                          className="text-emerald-700 hover:underline text-xs font-medium"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="text-blue-600 hover:underline text-xs font-medium"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="text-red-600 hover:underline text-xs font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-3 text-sm text-slate-600">
          <span>Showing {filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} entries</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs disabled:opacity-40 hover:bg-slate-100">Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => (
              <button key={i + 1} onClick={() => setCurrentPage(i + 1)}
                className={`px-2.5 py-1 border rounded-lg text-xs ${currentPage === i + 1 ? 'bg-[#0a2d5e] text-white border-[#0a2d5e]' : 'border-slate-300 hover:bg-slate-100'}`}>
                {i + 1}
              </button>
            ))}
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || totalPages === 0}
              className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs disabled:opacity-40 hover:bg-slate-100">Next</button>
          </div>
        </div>
      </div>

      {/* Add / Edit Customer Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowFormModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-800">
                {editingId ? 'Edit Customer Details' : 'Add New Customer'}
              </h3>
              <button onClick={() => setShowFormModal(false)} className="text-slate-400 hover:text-slate-700 text-lg font-bold">×</button>
            </div>

            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2 mb-4">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">
                    Registered Mobile (10 digits) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    required
                    value={form.registeredNumber}
                    onChange={e => setForm(f => ({ ...f, registeredNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    placeholder="10-digit mobile number"
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">Alternate Number</label>
                  <input
                    type="text"
                    maxLength={10}
                    value={form.alternateNumber}
                    onChange={e => setForm(f => ({ ...f, alternateNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-600">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">PIN Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={form.pin}
                    onChange={e => setForm(f => ({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">District</label>
                  <input
                    type="text"
                    value={form.district}
                    onChange={e => setForm(f => ({ ...f, district: e.target.value }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">State</label>
                  <SearchableSelect
                    value={form.state}
                    onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select State</option>
                    {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </SearchableSelect>
                </div>
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-600">Landmark</label>
                  <input
                    type="text"
                    value={form.landmark}
                    onChange={e => setForm(f => ({ ...f, landmark: e.target.value }))}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: '#0a2d5e' }}
                  className="px-5 py-2 text-white rounded-lg text-sm font-medium disabled:opacity-60"
                >
                  {saving ? 'Saving...' : (editingId ? 'Update Customer' : 'Create Customer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Customer Details + Complaint History Modal */}
      {viewingCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setViewingCustomer(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-800">{viewingCustomer.name || 'Customer'}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                    {viewingCustomer.customerCode}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Registered Mobile: {viewingCustomer.registeredNumber}
                </p>
              </div>
              <button onClick={() => setViewingCustomer(null)} className="text-slate-400 hover:text-slate-700 text-lg font-bold">×</button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-xl mb-5">
              <div><span className="text-xs text-slate-500 block">Email</span><span className="font-medium">{viewingCustomer.email || '—'}</span></div>
              <div><span className="text-xs text-slate-500 block">Alternate No</span><span className="font-medium">{viewingCustomer.alternateNumber || '—'}</span></div>
              <div className="col-span-2"><span className="text-xs text-slate-500 block">Address</span><span className="font-medium">{viewingCustomer.address || '—'}</span></div>
              <div><span className="text-xs text-slate-500 block">City / District</span><span className="font-medium">{[viewingCustomer.city, viewingCustomer.district].filter(Boolean).join(', ') || '—'}</span></div>
              <div><span className="text-xs text-slate-500 block">State / PIN</span><span className="font-medium">{[viewingCustomer.state, viewingCustomer.pin].filter(Boolean).join(' - ') || '—'}</span></div>
              <div className="col-span-2"><span className="text-xs text-slate-500 block">Landmark</span><span className="font-medium">{viewingCustomer.landmark || '—'}</span></div>
            </div>

            <h4 className="text-sm font-semibold text-slate-800 mb-2">
              Complaints Registered ({customerComplaints.length})
            </h4>
            {customerComplaints.length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center border border-slate-100 rounded-lg">
                No complaints registered for this mobile number yet.
              </div>
            ) : (
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left py-2 px-3">Complaint No</th>
                    <th className="text-left py-2 px-3">Product</th>
                    <th className="text-left py-2 px-3">Status</th>
                    <th className="text-center py-2 px-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {customerComplaints.map(comp => (
                    <tr key={comp._id} className="border-t border-slate-100">
                      <td className="py-2 px-3 font-semibold text-blue-700">{comp.complaintNo}</td>
                      <td className="py-2 px-3">{comp.productModel || comp.productCategory || '—'}</td>
                      <td className="py-2 px-3">{comp.status}</td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => { setViewingCustomer(null); navigate(`/complaint/edit/${comp._id}`) }}
                          className="text-blue-600 hover:underline font-medium"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
