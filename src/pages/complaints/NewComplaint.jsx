import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'
import { useDealers } from '../../hooks/useDealers'

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1',
  'Uttarakhand','West Bengal','Arunachal Pradesh','Bhutan','Meghalaya','Nagaland',
  'Rest of Maharashtra','Uttar Pradesh West','Uttar Pradesh East 2','Nepal',
  'Manipur','Mizoram','Pondicherry','Sikkim','Tripura']

export default function NewComplaint() {
  const navigate = useNavigate()
  const { categories, getGroups, getProducts } = useProductData()
  const { dealers } = useDealers()
  const [form, setForm] = useState({
    registeredNumber: '', alternateNumber: '', name: '', email: '',
    address: '', pin: '', city: '', district: '', landmark: '', state: '',
    siteCategory: 'Residential', serviceType: 'Repair & Service Call', userType: 'Customer',
    productCategory: '', productGroup: '', productModel: '', productName: '', dealerShop: '',
    dealerAddress: '', invoiceType: '', invoiceAvailable: '',
    invoiceNumber: '', purchaseDate: '', serviceCenterName: '', technicianName: '', remarks: '',
  })

  const [loading, setLoading] = useState(false)
  const [matchedCustomerId, setMatchedCustomerId] = useState('')
  const [landmarkOptions, setLandmarkOptions] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [serviceCenters, setServiceCenters] = useState([])
  const [scMappings, setScMappings] = useState([])
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    Promise.all([
      api.users.list().catch(() => []),
      api.serviceCenterMappings.list().catch(() => []),
    ]).then(([users, mappings]) => {
      setTechnicians(users.filter(u => u.userType === 'Technician'))
      setServiceCenters(users.filter(u => u.userType === 'Service Center'))
      setScMappings(mappings)
    })
  }, [])

  useEffect(() => {
    if (form.pin && form.pin.length === 6) {
      api.pincode.getDetails(form.pin).then(res => {
        setForm(f => ({
          ...f,
          city: res.city || '',
          district: res.district || '',
          state: res.state || ''
        }))
        setLandmarkOptions(res.landmarks || [])
      }).catch(err => {
        console.error('Failed to get pincode details:', err)
        setLandmarkOptions([])
      })
    } else {
      setLandmarkOptions([])
    }
  }, [form.pin])

  const handlePhoneBlur = async () => {
    const digits = String(form.registeredNumber || '').replace(/\D/g, '')
    if (digits.length !== 10) {
      setMatchedCustomerId('')
      return
    }
    try {
      const customer = await api.customers.getByPhone(digits)
      if (customer) {
        setMatchedCustomerId(customer.customerCode || '')
        setForm(f => ({
          ...f,
          registeredNumber: digits,
          alternateNumber: customer.alternateNumber || f.alternateNumber,
          name: customer.name || f.name,
          email: customer.email || f.email,
          address: customer.address || f.address,
          pin: customer.pin || f.pin,
          city: customer.city || f.city,
          district: customer.district || f.district,
          landmark: customer.landmark || f.landmark,
          state: customer.state || f.state,
        }))
      }
    } catch (err) {
      setMatchedCustomerId('')
      if (err.message !== 'Customer not found') console.error('Error fetching customer:', err)
    }
  }

  const handleSubmit = async (e, openDocs = false) => {
    if (e) e.preventDefault()
    const digits = String(form.registeredNumber || '').replace(/\D/g, '')
    if (!/^\d{10}$/.test(digits)) {
      alert('Registered Number must be a valid 10-digit mobile number.')
      return
    }
    setLoading(true)
    try {
      const payload = { ...form, registeredNumber: digits };
      if (!payload.technicianName && !payload.serviceCenterName) {
        payload.status = 'Not assigned';
      } else {
        payload.status = 'Open';
      }
      const created = await api.complaints.create(payload)
      if (openDocs && created?._id) {
        navigate(`/complaint/documents/${created._id}`)
      } else {
        alert('Complaint submitted and customer details saved!')
        navigate('/all-complaints')
      }
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Complaints</h1>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6">New Complaint</h2>

        {/* Row 1 */}
        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">
              Registered Number (10 digits) <span className="text-red-500">*</span>
            </label>
            <input
              maxLength={10}
              value={form.registeredNumber}
              onChange={e => set('registeredNumber', e.target.value.replace(/\D/g, '').slice(0, 10))}
              onBlur={handlePhoneBlur}
              placeholder="10-digit mobile number"
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white"
            />
            {matchedCustomerId ? (
              <span className="text-[11px] text-emerald-700 font-semibold">
                Existing Customer ID: {matchedCustomerId}
              </span>
            ) : form.registeredNumber.length === 10 && (
              <span className="text-[11px] text-blue-600">
                New customer — Customer ID will be auto-generated
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Alternate Number</label>
            <input value={form.alternateNumber} onChange={e => set('alternateNumber', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Name <span className="text-red-500">*</span></label>
            <input value={form.name} onChange={e => set('name', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Email</label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Address <span className="text-red-500">*</span></label>
            <input value={form.address} onChange={e => set('address', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">PIN <span className="text-red-500">*</span></label>
            <input value={form.pin} onChange={e => set('pin', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">City <span className="text-red-500">*</span></label>
            <input value={form.city} onChange={e => set('city', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">District <span className="text-red-500">*</span></label>
            <input value={form.district} onChange={e => set('district', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
        </div>

        {/* Row 3 */}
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
            <label className="text-sm text-gray-500">Landmark</label>
            {landmarkOptions.length > 0 ? (
              <SearchableSelect value={form.landmark} onChange={e => set('landmark', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {landmarkOptions.map(l => <option key={l} value={l}>{l}</option>)}
              </SearchableSelect>
            ) : (
              <input value={form.landmark} onChange={e => set('landmark', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            )}
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Site Category</label>
            <SearchableSelect value={form.siteCategory} onChange={e => set('siteCategory', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              <option>Residential</option><option>Commercial</option>
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Service Type</label>
            <SearchableSelect value={form.serviceType} onChange={e => set('serviceType', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              <option>Pre Installation</option><option>Installation Supervision</option>
              <option>Project Call</option><option>Repair & Service Call</option>
              <option>Manufacturing Defect</option><option>Transit Damage</option>
              <option>Display complaint</option>
            </SearchableSelect>
          </div>
        </div>

        {/* Row 4 */}
        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">User Type</label>
            <SearchableSelect value={form.userType} onChange={e => set('userType', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              <option>Customer</option><option>Dealer</option><option>Project</option>
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Invoice Available / Not Available</label>
            <SearchableSelect value={form.invoiceAvailable} onChange={e => set('invoiceAvailable', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              <option>Available</option><option>Not Available</option>
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Invoice Number</label>
            <input value={form.invoiceNumber} onChange={e => set('invoiceNumber', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Purchase Date</label>
            <input type="date" value={form.purchaseDate} onChange={e => set('purchaseDate', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
        </div>

        {/* Row 5 */}
        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Dealer Shop Name</label>
            <SearchableSelect value={form.dealerShop} onChange={e => {
              const shopName = e.target.value;
              const dealer = dealers.find(d => d.shopName === shopName);
              setForm(f => ({
                ...f,
                dealerShop: shopName,
                dealerAddress: dealer?.address || f.dealerAddress
              }));
            }}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {dealers
                .filter(d => !form.state || d.state === form.state)
                .map(d => <option key={d._id} value={d.shopName}>{d.shopName}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Dealer Address</label>
            <input value={form.dealerAddress} onChange={e => set('dealerAddress', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Documents</label>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSubmit(null, true)}
              style={{ background: '#0a2d5e' }}
              className="px-3 py-2 text-white text-xs font-medium rounded-lg hover:opacity-90 disabled:opacity-50"
            >
              View and Upload Documents
            </button>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Status</label>
            <SearchableSelect value={form.status || 'Not assigned'} onChange={e => set('status', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="Not assigned">Not assigned</option>
              <option value="Open">Open</option>
            </SearchableSelect>
          </div>
        </div>

        {/* Row 6 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Product Category</label>
            <SearchableSelect
              value={form.productCategory}
              onChange={e => setForm(f => ({ ...f, productCategory: e.target.value, productGroup: '', productModel: '', productName: '' }))}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Product Group</label>
            <SearchableSelect
              value={form.productGroup}
              onChange={e => setForm(f => ({ ...f, productGroup: e.target.value, productModel: '', productName: '' }))}
              disabled={!form.productCategory}
              className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${!form.productCategory ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <option value="">{form.productCategory ? 'Select Group' : '— Select category first —'}</option>
              {getGroups(form.productCategory).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Product Model No / SKU</label>
            <SearchableSelect
              value={form.productModel}
              onChange={e => {
                const sku = e.target.value
                const prod = getProducts(form.productCategory, form.productGroup).find(p => (p.modelNo || p.productName) === sku)
                setForm(f => ({ ...f, productModel: sku, productName: prod?.productName || '' }))
              }}
              disabled={!form.productGroup}
              className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${!form.productGroup ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <option value="">{form.productGroup ? 'Select Model No / SKU' : '— Select group first —'}</option>
              {getProducts(form.productCategory, form.productGroup).map(p => (
                <option key={p._id} value={p.modelNo || p.productName}>
                  {p.modelNo ? `${p.modelNo} — ${p.productName}` : p.productName}
                </option>
              ))}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Product Name</label>
            <input
              type="text"
              readOnly
              value={form.productName || ''}
              placeholder="Auto-filled from SKU"
              className="border border-gray-200 rounded px-2 py-2 text-sm bg-gray-100 text-gray-700 cursor-not-allowed"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Service Center</label>
            <SearchableSelect
              value={form.serviceCenterName}
              onChange={e => {
                set('serviceCenterName', e.target.value)
                set('technicianName', '')
              }}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
            >
              <option value="">Select Service Center</option>
              {serviceCenters
                .filter(sc => !form.state || !sc.state || sc.state === form.state)
                .map(sc => (
                  <option key={sc._id} value={sc.name}>{sc.name}</option>
                ))}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Technician Name</label>
            <SearchableSelect value={form.technicianName} onChange={e => set('technicianName', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {technicians
                .filter(t => !form.state || t.state === form.state)
                .map(t => <option key={t._id} value={t.name}>{t.name}</option>)}
            </SearchableSelect>
          </div>
        </div>

        {/* Row 7 */}
        <div className="grid grid-cols-4 gap-6 mb-5">
          <div className="flex flex-col gap-1 col-span-2">
            <label className="text-sm text-gray-500">Remarks</label>
            <textarea value={form.remarks} maxLength={80} onChange={e => set('remarks', e.target.value)} rows="3"
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white resize-none" />
          </div>
        </div>

        <button type="button" onClick={handleSubmit} disabled={loading} style={{ background: '#0a2d5e' }}
          className="px-8 py-2 text-white font-medium rounded text-sm mb-4 disabled:opacity-50">
          {loading ? 'SUBMITTING...' : 'SUBMIT'}
        </button>

        <p className="text-sm italic" style={{ color: '#c0392b' }}>
          Note:- Warranty Status : *Terms and Condition applied.
        </p>
      </div>
    </div>
  )
}
