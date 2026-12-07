import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import BulkUploadUI from '../../components/BulkUploadUI'

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1','Uttarakhand','West Bengal','Uttar Pradesh West','Uttar Pradesh East 2']

export default function AddDealerShop() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ shopName: '', ownerName: '', mobile: '', email: '', address: '', city: '', district: '', state: '', landmark: '', pin: '', zone: '' })
  const [landmarkOptions, setLandmarkOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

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

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.dealers.create(form)
      alert('Dealer shop added successfully!')
      navigate('/dealer-shop-list')
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Dealer Shops</h1>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6">Add Dealer Shop</h2>
        
        <BulkUploadUI 
          type="dealers" 
          fields={['shopName', 'ownerName', 'mobile', 'email', 'address', 'city', 'district', 'state', 'landmark', 'pin', 'zone']} 
          onComplete={() => navigate('/dealer-shop-list')} 
        />
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Shop Name <span className="text-red-500">*</span></label>
              <input type="text" required value={form.shopName} onChange={set('shopName')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Owner Name <span className="text-red-500">*</span></label>
              <input type="text" required value={form.ownerName} onChange={set('ownerName')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Mobile <span className="text-red-500">*</span></label>
              <input type="text" required value={form.mobile} onChange={set('mobile')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Email</label>
              <input type="email" value={form.email} onChange={set('email')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Address <span className="text-red-500">*</span></label>
              <input type="text" required value={form.address} onChange={set('address')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">PIN Code <span className="text-red-500">*</span></label>
              <input type="text" required value={form.pin} onChange={set('pin')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">City <span className="text-red-500">*</span></label>
              <input type="text" required value={form.city} onChange={set('city')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">District <span className="text-red-500">*</span></label>
              <input type="text" required value={form.district} onChange={set('district')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">State <span className="text-red-500">*</span></label>
              <SearchableSelect required value={form.state} onChange={set('state')}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {STATES.map(s => <option key={s}>{s}</option>)}
              </SearchableSelect>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Landmark <span className="text-red-500">*</span></label>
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
              <label className="text-sm text-gray-500">Zone</label>
              <SearchableSelect value={form.zone} onChange={set('zone')}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {['North','South','East','West','Central'].map(o => <option key={o}>{o}</option>)}
              </SearchableSelect>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={loading} className="px-8 py-2 text-white font-medium rounded text-sm disabled:opacity-50" style={{ background: '#0a2d5e' }}>
              {loading ? 'Saving...' : 'SUBMIT'}
            </button>
            <button type="button" onClick={() => navigate('/dealer-shop-list')} className="px-6 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
