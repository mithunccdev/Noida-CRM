import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useProductData } from '../../hooks/useProductData'
import { useDealers } from '../../hooks/useDealers'

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh','Puducherry']
const MAX_REMARKS = 80

export default function ComplaintEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const isServiceCenter = currentUser?.userType === 'Service Center'
  const { categories, allProducts, allSpareParts, getGroups, getProducts, getSpareParts } = useProductData()
  const { dealers } = useDealers()
  const [form, setForm] = useState(null)
  const [savedStatus, setSavedStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [landmarkOptions, setLandmarkOptions] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [serviceCenters, setServiceCenters] = useState([])
  const [scMappings, setScMappings] = useState([])
  const [sdrMappings, setSdrMappings] = useState([])
  const [sdrItems, setSdrItems] = useState([])
  const [docCount, setDocCount] = useState(0)
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  useEffect(() => {
    Promise.all([
      api.users.list().catch(() => []),
      api.serviceCenterMappings.list().catch(() => []),
      api.complaintDocuments.list(id).catch(() => []),
      api.sdrMappings.list().catch(() => []),
      api.sdr.list().catch(() => []),
    ]).then(([users, mappings, docs, sdrMaps, sdrs]) => {
      setTechnicians(users.filter(u => u.userType === 'Technician'))
      setServiceCenters(users.filter(u => u.userType === 'Service Center'))
      setScMappings(mappings)
      setDocCount(docs.length)
      setSdrMappings((sdrMaps || []).filter(m => !m.status || m.status === 'Active'))
      setSdrItems((sdrs || []).filter(s => !s.status || s.status === 'Active'))
    })
  }, [id])

  useEffect(() => {
    const loadComplaint = async () => {
      try {
        const data = await api.complaints.list()
        const complaint = data.find(c => c._id === id)
        if (complaint) {
          setSavedStatus(complaint.status || 'Open')
          setForm({
            registeredNumber: complaint.registeredNumber || '',
            alternateNumber: complaint.alternateNumber || '',
            name: complaint.name || '',
            email: complaint.email || '',
            address: complaint.address || '',
            pin: complaint.pin || '',
            city: complaint.city || '',
            district: complaint.district || '',
            landmark: complaint.landmark || '',
            state: complaint.state || '',
            siteCategory: complaint.siteCategory || '',
            serviceType: complaint.serviceType || '',
            userType: complaint.userType || '',
            productCategory: complaint.productCategory || '',
            productGroup: complaint.productGroup || '',
            productModel: complaint.productModel || '',
            productName: complaint.productName || '',
            dealerShop: complaint.dealerShop || '',
            dealerAddress: complaint.dealerAddress || '',
            invoiceAvailable: complaint.invoiceAvailable || 'Not Available',
            invoiceNumber: complaint.invoiceNumber || '',
            purchaseDate: /^\d{2}-\d{2}-\d{4}$/.test(complaint.purchaseDate || '')
              ? complaint.purchaseDate.split('-').reverse().join('-')
              : (complaint.purchaseDate || ''),
            serviceCenterName: complaint.serviceCenterName || '',
            technicianName: complaint.technicianName || '',
            status: complaint.status || 'Open',
            closureType: complaint.closureType || '',
            chargeType: complaint.chargeType || '',
            spareCharge: complaint.spareCharge ?? '',
            serviceCharge: complaint.serviceCharge ?? '',
            totalCharge: complaint.totalCharge ?? 0,
            closedProducts: Array.isArray(complaint.closedProducts) ? complaint.closedProducts : [],
            closedReplacements: Array.isArray(complaint.closedReplacements) ? complaint.closedReplacements : [],
            closedSpareParts: Array.isArray(complaint.closedSpareParts) ? complaint.closedSpareParts : [],
            symptoms: complaint.symptoms || '',
            defect: complaint.defect || '',
            repair: complaint.repair || '',
            remarks: complaint.remarks || '',
            complaintNo: complaint.complaintNo || '',
            logs: complaint.logs || [],
          })
        } else {
          setError('Complaint not found')
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadComplaint()
  }, [id])

  useEffect(() => {
    if (form?.pin && form.pin.length === 6) {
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
  }, [form?.pin])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.status === 'Closed') {
      if (!form.closureType) {
        alert('Please select Closure Type (Without Spare/Replacement, With spare part, or With Replacement).')
        return
      }
      if (form.closureType === 'With spare part') {
        const rows = form.closedSpareParts || []
        if (rows.length === 0) {
          alert('Please add at least one spare part.')
          return
        }
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i]
          if (!r.productCategory || !r.productGroup || !r.productModel || !r.sparePart || !r.quantity || Number(r.quantity) <= 0) {
            alert(`Row ${i + 1}: Product Category, Product Group, Product Model, Spare Part, and Quantity (> 0) are mandatory.`)
            return
          }
        }
      }
      if (form.closureType === 'With spare part' || form.closureType === 'Without Spare/Replacement') {
        if (!form.chargeType) {
          alert('Please select FOC or Chargeable.')
          return
        }
        if (form.chargeType === 'Chargeable') {
          if (form.closureType === 'With spare part' && (form.spareCharge === '' || form.spareCharge === null || Number(form.spareCharge) < 0)) {
            alert('Please enter Spare Charge.')
            return
          }
          if (form.serviceCharge === '' || form.serviceCharge === null || Number(form.serviceCharge) < 0) {
            alert('Please enter Service Charge.')
            return
          }
        }
      }
      if (form.closureType === 'With Replacement') {
        const rows = form.closedReplacements || []
        if (rows.length === 0) {
          alert('Please add at least one replacement product.')
          return
        }
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i]
          if (!r.productCategory || !r.productGroup || !r.productModel || !r.quantity || Number(r.quantity) <= 0) {
            alert(`Replacement Row ${i + 1}: Product Category, Product Group, Product Model Name/Number, and Quantity (> 0) are mandatory.`)
            return
          }
        }
      }
    }
    setSaving(true)
    try {
      const payload = { ...form };
      if (payload.status !== 'Closed') {
        payload.closureType = '';
        payload.chargeType = '';
        payload.spareCharge = 0;
        payload.serviceCharge = 0;
        payload.totalCharge = 0;
        payload.closedProducts = [];
        payload.closedReplacements = [];
        payload.closedSpareParts = [];
      } else {
        if (payload.closureType !== 'With spare part') payload.closedSpareParts = [];
        if (payload.closureType !== 'Without Spare/Replacement') payload.closedProducts = [];
        if (payload.closureType !== 'With Replacement') payload.closedReplacements = [];
        if (payload.closureType === 'With Replacement') {
          payload.chargeType = '';
          payload.spareCharge = 0;
          payload.serviceCharge = 0;
          payload.totalCharge = 0;
        } else if (payload.chargeType === 'FOC') {
          payload.spareCharge = 0;
          payload.serviceCharge = 0;
          payload.totalCharge = 0;
        } else {
          const spChg = payload.closureType === 'With spare part' ? (Number(payload.spareCharge) || 0) : 0;
          const srvChg = Number(payload.serviceCharge) || 0;
          payload.spareCharge = spChg;
          payload.serviceCharge = srvChg;
          payload.totalCharge = spChg + srvChg;
        }
      }
      // If was Not assigned and now has a technician, move to Open
      if (payload.status === 'Not assigned' && payload.technicianName) {
        payload.status = 'Open';
      }
      await api.complaints.update(id, payload)
      setSavedStatus(payload.status)
      alert('Complaint updated successfully!')
      navigate('/all-complaints')
    } catch (err) {
      alert('Failed to update: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const isClosedOrCancelled = savedStatus === 'Closed' || savedStatus === 'Cancelled'

  if (loading) return <div className="p-8 text-gray-500">Loading complaint...</div>
  if (error) return <div className="p-8 text-red-500">Error: {error}</div>
  if (!form) return null

  const activeProductGroups = (() => {
    if (form.status === 'Closed') {
      const grpList = [
        ...(form.closedProducts || []).map(r => r.productGroup),
        ...(form.closedSpareParts || []).map(r => r.productGroup),
        ...(form.closedReplacements || []).map(r => r.productGroup),
        form.productGroup,
      ].filter(Boolean)
      return Array.from(new Set(grpList))
    }
    return form.productGroup ? [form.productGroup] : []
  })()

  const groupSymptomRows = sdrMappings.filter(m => !m.mappingType || m.mappingType === 'group_symptom' || m.mappingType === 'combined')
  const symptomDefectRows = sdrMappings.filter(m => !m.mappingType || m.mappingType === 'symptom_defect' || m.mappingType === 'combined')
  const defectRepairRows = sdrMappings.filter(m => !m.mappingType || m.mappingType === 'defect_repair' || m.mappingType === 'combined')

  const symptomOptions = (() => {
    const filteredByGrp = activeProductGroups.length > 0
      ? groupSymptomRows.filter(m => activeProductGroups.includes(m.productGroup))
      : groupSymptomRows
    const mapped = Array.from(new Set(filteredByGrp.map(m => m.symptom).filter(Boolean)))
    if (mapped.length > 0) return mapped
    if (groupSymptomRows.length > 0) return Array.from(new Set(groupSymptomRows.map(m => m.symptom).filter(Boolean)))
    const fromSdr = Array.from(new Set(sdrItems.filter(s => s.sdrType === 'Symptom').map(s => s.sdrValue).filter(Boolean)))
    return fromSdr.length > 0 ? fromSdr : ['Leakage', 'No Water Flow', 'Low Pressure', 'Noise', 'Physical Damage', 'Improper Installation']
  })()

  const defectOptions = (() => {
    const pool = form.symptoms
      ? symptomDefectRows.filter(m => m.symptom === form.symptoms)
      : symptomDefectRows
    const mapped = Array.from(new Set(pool.map(m => m.defect).filter(Boolean)))
    if (mapped.length > 0) return mapped
    if (symptomDefectRows.length === 0) {
      const fromSdr = Array.from(new Set(sdrItems.filter(s => s.sdrType === 'Defect').map(s => s.sdrValue).filter(Boolean)))
      return fromSdr.length > 0 ? fromSdr : ['Manufacturing Defect', 'Installation Issue', 'Wear & Tear', 'Misuse', 'Transit Damage']
    }
    return []
  })()

  const repairOptions = (() => {
    const pool = form.defect
      ? defectRepairRows.filter(m => m.defect === form.defect)
      : defectRepairRows
    const mapped = Array.from(new Set(pool.map(m => m.repair).filter(Boolean)))
    if (mapped.length > 0) return mapped
    if (defectRepairRows.length === 0) {
      const fromSdr = Array.from(new Set(sdrItems.filter(s => s.sdrType === 'Repair').map(s => s.sdrValue).filter(Boolean)))
      return fromSdr.length > 0 ? fromSdr : ['Replaced Part', 'Repaired on Site', 'Customer Education', 'Warranty Replacement', 'No Action Required']
    }
    return []
  })()

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg text-blue-800 font-semibold">Complaints</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/complaint/documents/${id}`)}
            className="px-3 py-1.5 border border-gray-300 bg-white rounded text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Documents
          </button>
          <button
            type="button"
            onClick={() => navigate(`/complaint/report/${id}`)}
            style={{ background: '#0a2d5e' }}
            className="px-3 py-1.5 rounded text-xs font-medium text-white hover:opacity-90 flex items-center gap-1.5"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/>
            </svg>
            View / Print Service Report
          </button>
        </div>
      </div>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6">
          Complaint Details : <span className="font-bold">{form.complaintNo || id}</span>
        </h2>

        <form onSubmit={handleSubmit}>
          {/* Row 1 */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Registered Number <span className="text-red-500">*</span></label>
              <input type="text" value={form.registeredNumber} onChange={set('registeredNumber')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Alternate Number</label>
              <input type="text" value={form.alternateNumber} onChange={set('alternateNumber')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Name <span className="text-red-500">*</span></label>
              <input type="text" value={form.name} onChange={set('name')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Email</label>
              <input type="email" value={form.email} onChange={set('email')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Address <span className="text-red-500">*</span></label>
              <input type="text" value={form.address} onChange={set('address')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">PIN</label>
              <input type="text" value={form.pin} onChange={set('pin')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">City <span className="text-red-500">*</span></label>
              <input type="text" value={form.city} onChange={set('city')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">District <span className="text-red-500">*</span></label>
              <input type="text" value={form.district} onChange={set('district')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          {/* Row 3 */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">State <span className="text-red-500">*</span></label>
              <SearchableSelect value={form.state} onChange={set('state')} className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {STATES.map(s => <option key={s}>{s}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Landmark</label>
              {landmarkOptions.length > 0 ? (
                <SearchableSelect value={form.landmark} onChange={set('landmark')}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option value="">Select</option>
                  {landmarkOptions.map(l => <option key={l} value={l}>{l}</option>)}
                </SearchableSelect>
              ) : (
                <input type="text" value={form.landmark} onChange={set('landmark')}
                  className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Site Category</label>
              <SearchableSelect value={form.siteCategory} onChange={set('siteCategory')} className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {['Residential','Commercial'].map(o => <option key={o}>{o}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Service Type</label>
              <SearchableSelect value={form.serviceType} onChange={set('serviceType')} className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {['Pre Installation','Installation Supervision','Project Call','Repair & Service Call','Manufacturing Defect','Transit Damage','Display complaint'].map(o => <option key={o}>{o}</option>)}
              </SearchableSelect>
            </div>
          </div>

          {/* Row 4 */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">User Type</label>
              <SearchableSelect value={form.userType} onChange={set('userType')} className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {['Customer','Dealer','Project'].map(o => <option key={o}>{o}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Invoice Available</label>
              <SearchableSelect value={form.invoiceAvailable} onChange={set('invoiceAvailable')} className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                {['Available','Not Available'].map(o => <option key={o}>{o}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Invoice Number</label>
              <input type="text" value={form.invoiceNumber} onChange={set('invoiceNumber')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Purchase Date</label>
              <input type="date" value={form.purchaseDate} onChange={set('purchaseDate')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          {/* Row 5 */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Dealer Shop Name</label>
              <SearchableSelect value={form.dealerShop || ''} onChange={e => {
                const val = e.target.value;
                const dealer = dealers.find(d => d.shopName === val);
                setForm(f => ({ ...f, dealerShop: val, dealerAddress: dealer?.address || f.dealerAddress }));
              }} className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {dealers
                  .filter(d => !form.state || d.state === form.state)
                  .map(d => <option key={d._id} value={d.shopName}>{d.shopName}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Dealer Address</label>
              <input type="text" value={form.dealerAddress} onChange={set('dealerAddress')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Documents</label>
              <button
                type="button"
                onClick={() => navigate(`/complaint/documents/${id}`)}
                style={{ background: '#0a2d5e' }}
                className="px-3 py-2 text-white text-xs font-medium rounded-lg hover:opacity-90 text-left flex items-center justify-between"
              >
                <span>View and Upload Documents</span>
                {docCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
                    {docCount}
                  </span>
                )}
              </button>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Status <span className="text-red-500">*</span></label>
              <SearchableSelect value={form.status} onChange={e => {
                const nextStatus = e.target.value
                setForm(f => ({
                  ...f,
                  status: nextStatus,
                  closureType: nextStatus === 'Closed' ? f.closureType : '',
                }))
              }}
                disabled={isClosedOrCancelled}
                className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${isClosedOrCancelled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <option value="">Select</option>
                {['Not assigned', 'Open', 'Open(Spare Parts)', 'Open(Replacement)', 'Closed', 'Cancelled'].map(o => <option key={o}>{o}</option>)}
              </SearchableSelect>
            </div>
            {form.status === 'Closed' && (
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">
                  Closure Type <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  required
                  disabled={isClosedOrCancelled}
                  value={form.closureType || ''}
                  onChange={e => {
                    const nextType = e.target.value
                    setForm(f => ({
                      ...f,
                      closureType: nextType,
                      closedProducts:
                        nextType === 'Without Spare/Replacement' && (!f.closedProducts || f.closedProducts.length === 0)
                          ? [{
                              productCategory: f.productCategory || '',
                              productGroup: f.productGroup || '',
                              productModel: f.productModel || '',
                              productName: f.productName || allProducts.find(p => p.modelNo === f.productModel || p.productName === f.productModel)?.productName || '',
                            }]
                          : f.closedProducts,
                      closedReplacements:
                        nextType === 'With Replacement' && (!f.closedReplacements || f.closedReplacements.length === 0)
                          ? [{
                              productCategory: f.productCategory || '',
                              productGroup: f.productGroup || '',
                              productModel: f.productModel || '',
                              productName: f.productName || allProducts.find(p => p.modelNo === f.productModel || p.productName === f.productModel)?.productName || '',
                              quantity: 1,
                            }]
                          : f.closedReplacements,
                      closedSpareParts:
                        nextType === 'With spare part' && (!f.closedSpareParts || f.closedSpareParts.length === 0)
                          ? [{
                              productCategory: f.productCategory || '',
                              productGroup: f.productGroup || '',
                              productModel: f.productModel || '',
                              productName: f.productName || allProducts.find(p => p.modelNo === f.productModel || p.productName === f.productModel)?.productName || '',
                              sparePartCode: '',
                              sparePart: '',
                              quantity: 1,
                            }]
                          : f.closedSpareParts,
                    }))
                  }}
                  className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${isClosedOrCancelled ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <option value="">Select Closure Type</option>
                  <option value="Without Spare/Replacement">Without Spare/Replacement</option>
                  <option value="With spare part">With spare part</option>
                  <option value="With Replacement">With Replacement</option>
                </SearchableSelect>
              </div>
            )}
            {form.status === 'Closed' && (form.closureType === 'With spare part' || form.closureType === 'Without Spare/Replacement') && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-sm text-gray-500">
                    Billing Type (FOC / Chargeable) <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    required
                    disabled={isClosedOrCancelled}
                    value={form.chargeType || ''}
                    onChange={e => {
                      const nextChargeType = e.target.value
                      setForm(f => ({
                        ...f,
                        chargeType: nextChargeType,
                        spareCharge: nextChargeType === 'FOC' ? 0 : (f.closureType === 'With spare part' ? (f.spareCharge === 0 ? '' : f.spareCharge) : 0),
                        serviceCharge: nextChargeType === 'FOC' ? 0 : (f.serviceCharge === 0 ? '' : f.serviceCharge),
                        totalCharge: nextChargeType === 'FOC' ? 0 : ((f.closureType === 'With spare part' ? (Number(f.spareCharge) || 0) : 0) + (Number(f.serviceCharge) || 0)),
                      }))
                    }}
                    className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${isClosedOrCancelled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <option value="">Select FOC / Chargeable</option>
                    <option value="FOC">FOC</option>
                    <option value="Chargeable">Chargeable</option>
                  </SearchableSelect>
                </div>

                {form.chargeType === 'Chargeable' && form.closureType === 'With spare part' && (
                  <div className="flex flex-col gap-1">
                    <label className="text-sm text-gray-500">
                      Spare Charge <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      disabled={isClosedOrCancelled}
                      value={form.spareCharge}
                      onChange={e => {
                        const val = e.target.value
                        setForm(f => ({
                          ...f,
                          spareCharge: val,
                          totalCharge: (Number(val) || 0) + (Number(f.serviceCharge) || 0),
                        }))
                      }}
                      placeholder="0.00"
                      className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500 ${isClosedOrCancelled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                  </div>
                )}

                {form.chargeType === 'Chargeable' && (
                  <div className="flex flex-col gap-1">
                    <label className="text-sm text-gray-500">
                      Service Charge <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      disabled={isClosedOrCancelled}
                      value={form.serviceCharge}
                      onChange={e => {
                        const val = e.target.value
                        setForm(f => ({
                          ...f,
                          serviceCharge: val,
                          totalCharge: (f.closureType === 'With spare part' ? (Number(f.spareCharge) || 0) : 0) + (Number(val) || 0),
                        }))
                      }}
                      placeholder="0.00"
                      className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500 ${isClosedOrCancelled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                  </div>
                )}

                {(form.chargeType === 'FOC' || form.chargeType === 'Chargeable') && (
                  <div className="flex flex-col gap-1">
                    <label className="text-sm text-gray-500">Total Charge</label>
                    <input
                      type="number"
                      readOnly
                      value={
                        form.chargeType === 'FOC'
                          ? 0
                          : (form.closureType === 'With spare part' ? (Number(form.spareCharge) || 0) : 0) +
                            (Number(form.serviceCharge) || 0)
                      }
                      className="border border-gray-200 rounded px-2 py-2 text-sm bg-gray-100 font-semibold text-gray-800 cursor-not-allowed"
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Row 6 (hidden when Status = Closed since Closure Type sections handle products/spares) */}
          {form.status !== 'Closed' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Product Category</label>
                <SearchableSelect
                  value={form.productCategory}
                  onChange={e => setForm(f => ({ ...f, productCategory: e.target.value, productGroup: '', productModel: '', productName: '' }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
                >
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
                    <option key={p._id} value={p.modelNo || p.productName}>{p.modelNo || p.productName}</option>
                  ))}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Product Name</label>
                <input
                  type="text"
                  readOnly
                  value={form.productName || allProducts.find(p => p.modelNo === form.productModel || p.productName === form.productModel)?.productName || ''}
                  placeholder="Auto-filled from SKU"
                  className="border border-gray-200 rounded px-2 py-2 text-sm bg-gray-100 text-gray-700 cursor-not-allowed"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Symptoms <span className="text-red-500">*</span></label>
                <SearchableSelect
                  value={form.symptoms}
                  onChange={e => setForm(f => ({ ...f, symptoms: e.target.value, defect: '', repair: '' }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
                >
                  <option value="">Select Symptoms</option>
                  {form.symptoms && !symptomOptions.includes(form.symptoms) && <option value={form.symptoms}>{form.symptoms}</option>}
                  {symptomOptions.map(o => <option key={o} value={o}>{o}</option>)}
                </SearchableSelect>
              </div>
            </div>
          )}

          {/* Conditional Products Repeater when Status = Closed & Closure Type = Without Spare/Replacement */}
          {form.status === 'Closed' && form.closureType === 'Without Spare/Replacement' && (
            <div className="mb-6 border border-emerald-200 bg-emerald-50/40 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Products Serviced (Without Spare / Replacement)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select Product Category, Group, and Model (add multiple products if needed)
                  </p>
                </div>
                {!isClosedOrCancelled && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm(f => ({
                        ...f,
                        closedProducts: [
                          ...(f.closedProducts || []),
                          {
                            productCategory: f.productCategory || '',
                            productGroup: f.productGroup || '',
                            productModel: f.productModel || '',
                          },
                        ],
                      }))
                    }
                    style={{ background: '#0a2d5e' }}
                    className="px-3 py-1.5 text-white text-xs font-medium rounded-lg hover:opacity-90"
                  >
                    + Add Product
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {(form.closedProducts || []).map((row, idx) => {
                  const rowProducts = getProducts(row.productCategory, row.productGroup)
                  const updateProdRow = (patch) => {
                    setForm(f => ({
                      ...f,
                      closedProducts: (f.closedProducts || []).map((r, i) => (i === idx ? { ...r, ...patch } : r)),
                    }))
                  }
                  const removeProdRow = () => {
                    setForm(f => ({
                      ...f,
                      closedProducts: (f.closedProducts || []).filter((_, i) => i !== idx),
                    }))
                  }

                  return (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end bg-white p-3 rounded-lg border border-slate-200">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Category</label>
                        <SearchableSelect
                          disabled={isClosedOrCancelled}
                          value={row.productCategory}
                          onChange={e => updateProdRow({ productCategory: e.target.value, productGroup: '', productModel: '', productName: '' })}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Category</option>
                          {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Group</label>
                        <SearchableSelect
                          disabled={isClosedOrCancelled || !row.productCategory}
                          value={row.productGroup}
                          onChange={e => updateProdRow({ productGroup: e.target.value, productModel: '', productName: '' })}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Group</option>
                          {getGroups(row.productCategory).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Model No / SKU</label>
                        <SearchableSelect
                          disabled={isClosedOrCancelled || !row.productGroup}
                          value={row.productModel}
                          onChange={e => {
                            const sku = e.target.value
                            const prod = rowProducts.find(p => (p.modelNo || p.productName) === sku)
                            updateProdRow({ productModel: sku, productName: prod?.productName || '' })
                          }}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select SKU</option>
                          {rowProducts.map(p => (
                            <option key={p._id} value={p.modelNo || p.productName}>
                              {p.modelNo || p.productName}
                            </option>
                          ))}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Name</label>
                        <input
                          type="text"
                          readOnly
                          value={row.productName || allProducts.find(p => p.modelNo === row.productModel || p.productName === row.productModel)?.productName || ''}
                          placeholder="Auto-filled from SKU"
                          className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-100 text-slate-700 cursor-not-allowed"
                        />
                      </div>

                      <div className="flex items-center justify-end">
                        {!isClosedOrCancelled && (form.closedProducts || []).length > 1 && (
                          <button
                            type="button"
                            onClick={removeProdRow}
                            className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Conditional Spare Parts Repeater when Status = Closed & Closure Type = With spare part */}
          {form.status === 'Closed' && form.closureType === 'With spare part' && (
            <div className="mb-6 border border-blue-200 bg-blue-50/40 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Spare Parts Used <span className="text-red-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select Product Category, Group, Model, Spare Part, and Quantity (add multiple rows if needed)
                  </p>
                </div>
                {!isClosedOrCancelled && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm(f => ({
                        ...f,
                        closedSpareParts: [
                          ...(f.closedSpareParts || []),
                          {
                            productCategory: f.productCategory || '',
                            productGroup: f.productGroup || '',
                            productModel: f.productModel || '',
                            sparePart: '',
                            quantity: 1,
                          },
                        ],
                      }))
                    }
                    style={{ background: '#0a2d5e' }}
                    className="px-3 py-1.5 text-white text-xs font-medium rounded-lg hover:opacity-90"
                  >
                    + Add Spare Part
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {(form.closedSpareParts || []).map((row, idx) => {
                  const rowProducts = getProducts(row.productCategory, row.productGroup)
                  const selectedProd = rowProducts.find(p => (p.modelNo || p.productName) === row.productModel)
                  const rowSpares = getSpareParts(row.productCategory, row.productGroup, selectedProd?.productName || '')
                  const updateSpareRow = (patch) => {
                    setForm(f => ({
                      ...f,
                      closedSpareParts: (f.closedSpareParts || []).map((r, i) => (i === idx ? { ...r, ...patch } : r)),
                    }))
                  }
                  const removeSpareRow = () => {
                    setForm(f => ({
                      ...f,
                      closedSpareParts: (f.closedSpareParts || []).filter((_, i) => i !== idx),
                    }))
                  }

                  return (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-3 items-end bg-white p-3 rounded-lg border border-slate-200">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Category *</label>
                        <SearchableSelect
                          required
                          disabled={isClosedOrCancelled}
                          value={row.productCategory}
                          onChange={e => updateSpareRow({ productCategory: e.target.value, productGroup: '', productModel: '', productName: '', sparePartCode: '', sparePart: '' })}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Category</option>
                          {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Group *</label>
                        <SearchableSelect
                          required
                          disabled={isClosedOrCancelled || !row.productCategory}
                          value={row.productGroup}
                          onChange={e => updateSpareRow({ productGroup: e.target.value, productModel: '', productName: '', sparePartCode: '', sparePart: '' })}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Group</option>
                          {getGroups(row.productCategory).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Model No / SKU *</label>
                        <SearchableSelect
                          required
                          disabled={isClosedOrCancelled || !row.productGroup}
                          value={row.productModel}
                          onChange={e => {
                            const sku = e.target.value
                            const prod = rowProducts.find(p => (p.modelNo || p.productName) === sku)
                            updateSpareRow({ productModel: sku, productName: prod?.productName || '', sparePartCode: '', sparePart: '' })
                          }}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select SKU</option>
                          {rowProducts.map(p => (
                            <option key={p._id} value={p.modelNo || p.productName}>
                              {p.modelNo || p.productName}
                            </option>
                          ))}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Name *</label>
                        <input
                          type="text"
                          readOnly
                          value={row.productName || allProducts.find(p => p.modelNo === row.productModel || p.productName === row.productModel)?.productName || ''}
                          placeholder="Auto-filled from SKU"
                          className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-100 text-slate-700 cursor-not-allowed"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Spare Part SKU / Code *</label>
                        <SearchableSelect
                          required
                          disabled={isClosedOrCancelled || !row.productModel}
                          value={row.sparePartCode || allSpareParts.find(sp => sp.sparePartName === row.sparePart)?.sparePartCode || ''}
                          onChange={e => {
                            const code = e.target.value
                            const sp = rowSpares.find(s => (s.sparePartCode || s.sparePartName) === code)
                            updateSpareRow({ sparePartCode: code, sparePart: sp?.sparePartName || '' })
                          }}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Spare SKU</option>
                          {rowSpares.map(sp => (
                            <option key={sp._id} value={sp.sparePartCode || sp.sparePartName}>
                              {sp.sparePartCode || sp.sparePartName}
                            </option>
                          ))}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Spare Part Name *</label>
                        <input
                          type="text"
                          readOnly
                          value={row.sparePart || ''}
                          placeholder="Auto-filled from SKU"
                          className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-100 text-slate-700 cursor-not-allowed"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Quantity *</label>
                        <input
                          type="number"
                          min="1"
                          required
                          disabled={isClosedOrCancelled}
                          value={row.quantity}
                          onChange={e => updateSpareRow({ quantity: e.target.value })}
                          className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                        />
                      </div>

                      <div className="flex items-center justify-end">
                        {!isClosedOrCancelled && (form.closedSpareParts || []).length > 1 && (
                          <button
                            type="button"
                            onClick={removeSpareRow}
                            className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Conditional Replacement Products Repeater when Status = Closed & Closure Type = With Replacement */}
          {form.status === 'Closed' && form.closureType === 'With Replacement' && (
            <div className="mb-6 border border-purple-200 bg-purple-50/40 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Replacement Products <span className="text-red-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select Product Category, Group, and Model (add multiple replacement products if needed)
                  </p>
                </div>
                {!isClosedOrCancelled && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm(f => ({
                        ...f,
                        closedReplacements: [
                          ...(f.closedReplacements || []),
                          {
                            productCategory: f.productCategory || '',
                            productGroup: f.productGroup || '',
                            productModel: f.productModel || '',
                            quantity: 1,
                          },
                        ],
                      }))
                    }
                    style={{ background: '#0a2d5e' }}
                    className="px-3 py-1.5 text-white text-xs font-medium rounded-lg hover:opacity-90"
                  >
                    + Add Product
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {(form.closedReplacements || []).map((row, idx) => {
                  const rowProducts = getProducts(row.productCategory, row.productGroup)
                  const updateRepRow = (patch) => {
                    setForm(f => ({
                      ...f,
                      closedReplacements: (f.closedReplacements || []).map((r, i) => (i === idx ? { ...r, ...patch } : r)),
                    }))
                  }
                  const removeRepRow = () => {
                    setForm(f => ({
                      ...f,
                      closedReplacements: (f.closedReplacements || []).filter((_, i) => i !== idx),
                    }))
                  }

                  return (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end bg-white p-3 rounded-lg border border-slate-200">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Category *</label>
                        <SearchableSelect
                          required
                          disabled={isClosedOrCancelled}
                          value={row.productCategory}
                          onChange={e => updateRepRow({ productCategory: e.target.value, productGroup: '', productModel: '', productName: '' })}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Category</option>
                          {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Group *</label>
                        <SearchableSelect
                          required
                          disabled={isClosedOrCancelled || !row.productCategory}
                          value={row.productGroup}
                          onChange={e => updateRepRow({ productGroup: e.target.value, productModel: '', productName: '' })}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select Group</option>
                          {getGroups(row.productCategory).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Model No / SKU *</label>
                        <SearchableSelect
                          required
                          disabled={isClosedOrCancelled || !row.productGroup}
                          value={row.productModel}
                          onChange={e => {
                            const sku = e.target.value
                            const prod = rowProducts.find(p => (p.modelNo || p.productName) === sku)
                            updateRepRow({ productModel: sku, productName: prod?.productName || '' })
                          }}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select SKU</option>
                          {rowProducts.map(p => (
                            <option key={p._id} value={p.modelNo || p.productName}>
                              {p.modelNo || p.productName}
                            </option>
                          ))}
                        </SearchableSelect>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Product Name *</label>
                        <input
                          type="text"
                          readOnly
                          value={row.productName || allProducts.find(p => p.modelNo === row.productModel || p.productName === row.productModel)?.productName || ''}
                          placeholder="Auto-filled from SKU"
                          className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-100 text-slate-700 cursor-not-allowed"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-600 font-medium">Quantity *</label>
                        <input
                          type="number"
                          min="1"
                          required
                          disabled={isClosedOrCancelled}
                          value={row.quantity ?? 1}
                          onChange={e => updateRepRow({ quantity: e.target.value })}
                          className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                        />
                      </div>

                      <div className="flex items-center justify-end">
                        {!isClosedOrCancelled && (form.closedReplacements || []).length > 1 && (
                          <button
                            type="button"
                            onClick={removeRepRow}
                            className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Row 7 & 8: Rearranged compact 4-column grid without empty gaps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-5">
            {form.status === 'Closed' && (
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Symptoms <span className="text-red-500">*</span></label>
                <SearchableSelect
                  value={form.symptoms}
                  onChange={e => setForm(f => ({ ...f, symptoms: e.target.value, defect: '', repair: '' }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
                >
                  <option value="">Select Symptoms</option>
                  {form.symptoms && !symptomOptions.includes(form.symptoms) && <option value={form.symptoms}>{form.symptoms}</option>}
                  {symptomOptions.map(o => <option key={o} value={o}>{o}</option>)}
                </SearchableSelect>
              </div>
            )}
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Defect <span className="text-red-500">*</span></label>
              <SearchableSelect
                value={form.defect}
                onChange={e => setForm(f => ({ ...f, defect: e.target.value, repair: '' }))}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
              >
                <option value="">{form.symptoms ? 'Select Defect' : '— Select symptom first —'}</option>
                {form.defect && !defectOptions.includes(form.defect) && <option value={form.defect}>{form.defect}</option>}
                {defectOptions.map(o => <option key={o} value={o}>{o}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Repair <span className="text-red-500">*</span></label>
              <SearchableSelect
                value={form.repair}
                onChange={set('repair')}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
              >
                <option value="">{form.defect ? 'Select Repair' : '— Select defect first —'}</option>
                {form.repair && !repairOptions.includes(form.repair) && <option value={form.repair}>{form.repair}</option>}
                {repairOptions.map(o => <option key={o} value={o}>{o}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Service Center</label>
              <SearchableSelect
                disabled={isServiceCenter}
                value={form.serviceCenterName || ''}
                onChange={e => setForm(f => ({ ...f, serviceCenterName: e.target.value, technicianName: '' }))}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
              >
                <option value="">Select Service Center</option>
                {serviceCenters
                  .filter(sc => !form.state || !sc.state || sc.state === form.state)
                  .map(sc => <option key={sc._id} value={sc.name}>{sc.name}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Technician Name</label>
              <SearchableSelect value={form.technicianName} onChange={set('technicianName')} className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {(() => {
                  const targetSc = isServiceCenter
                    ? (currentUser?.name || currentUser?.username)
                    : form.serviceCenterName
                  const scMap = targetSc
                    ? scMappings.find(m => m.serviceCenterName === targetSc || m.serviceCenterUsername === targetSc || m.serviceCenterId === currentUser?.id)
                    : null
                  const list = scMap
                    ? technicians.filter(t => (scMap.technicians || []).includes(t.name))
                    : technicians.filter(t => !form.state || t.state === form.state)
                  return list.map(t => <option key={t._id} value={t.name}>{t.name}</option>)
                })()}
              </SearchableSelect>
            </div>
            <div className={`flex flex-col gap-1 ${form.status === 'Closed' ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
              <label className="text-sm text-gray-500">Remarks <span className="text-red-500">*</span></label>
              <textarea value={form.remarks}
                onChange={e => { if (e.target.value.length <= MAX_REMARKS) set('remarks')(e) }}
                rows={2}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white resize-none" />
            </div>
          </div>

          <div className="flex gap-3 mb-6">
            {!isClosedOrCancelled && (
              <button type="submit" disabled={saving}
                className="px-8 py-2 text-white font-semibold rounded text-sm tracking-wide disabled:opacity-50"
                style={{ background: '#0a2d5e' }}>
                {saving ? 'UPDATING...' : 'UPDATE'}
              </button>
            )}
            <button type="button" onClick={() => navigate('/all-complaints')}
              className="px-6 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">
              Back
            </button>
          </div>

          {/* Logs Section */}
          {form.logs && form.logs.length > 0 && (
            <div className="mt-8 border-t pt-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Complaint History log</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border border-gray-200">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-4 py-2 border-b">Date & Time</th>
                      <th className="px-4 py-2 border-b">User</th>
                      <th className="px-4 py-2 border-b">Action</th>
                      <th className="px-4 py-2 border-b">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.logs.map((log, idx) => (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2">{new Date(log.date).toLocaleString()}</td>
                        <td className="px-4 py-2">{log.user}</td>
                        <td className="px-4 py-2">{log.action}</td>
                        <td className="px-4 py-2">{log.remarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <p className="text-sm">
            <span className="font-semibold text-gray-700">Note:-</span>{' '}
            <em className="text-red-500">Warranty Status : *Terms and Condition applied.</em>
          </p>
        </form>
      </div>
    </div>
  )
}
