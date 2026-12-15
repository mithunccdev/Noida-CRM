import SearchableSelect from '../../components/SearchableSelect'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'
import BulkUploadUI from '../../components/BulkUploadUI'

const SDR_TYPES = ['Symptom', 'Defect', 'Repair']
const STATUSES = ['Active', 'Inactive']

export default function NewSDR() {
  const navigate = useNavigate()
  const { categories, getGroups } = useProductData()
  const [form, setForm] = useState({ productCategory: '', productGroup: '', sdrType: '', sdrCode: '', sdrValue: '', status: '' })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.productCategory || !form.productGroup || !form.sdrType || !form.sdrCode || !form.sdrValue || !form.status) {
      alert('Please fill all required fields'); return
    }
    setLoading(true)
    try {
      await api.sdr.create(form)
      alert('SDR Created Successfully!')
      navigate('/all-sdr')
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-xl text-blue-800 font-semibold mb-4">CREATE SDR</h1>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6 pb-3 border-b border-gray-200">CREATE SDR (Symptom-Defect-Repair)</h2>
        
        <BulkUploadUI 
          type="sdr" 
          fields={['productCategory', 'productGroup', 'sdrType', 'sdrCode', 'sdrValue', 'status']} 
          templateNote="sdrType: Symptom / Defect / Repair · sdrCode: Symptom Code / Defect Code / Repair Code"
          onComplete={() => navigate('/all-sdr')} 
        />
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-5 items-end">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Product Category <span className="text-red-500">*</span></label>
            <SearchableSelect value={form.productCategory} onChange={e => { set('productCategory', e.target.value); set('productGroup', '') }}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Product Group <span className="text-red-500">*</span></label>
            <SearchableSelect value={form.productGroup} onChange={e => set('productGroup', e.target.value)}
              disabled={!form.productCategory}
              className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${!form.productCategory ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <option value="">{form.productCategory ? 'Select Group' : '— Select category first —'}</option>
              {getGroups(form.productCategory).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">SDR Type <span className="text-red-500">*</span></label>
            <SearchableSelect value={form.sdrType} onChange={e => set('sdrType', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {SDR_TYPES.map(t => <option key={t}>{t}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">
              {form.sdrType ? `${form.sdrType} Code` : 'SDR Code (Symptom/Defect/Repair)'} <span className="text-red-500">*</span>
            </label>
            <input type="text" value={form.sdrCode} onChange={e => set('sdrCode', e.target.value)} placeholder="e.g. SYM-01 / DEF-01 / REP-01"
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">
              {form.sdrType ? `${form.sdrType} Value` : 'SDR Value'} <span className="text-red-500">*</span>
            </label>
            <input type="text" value={form.sdrValue} onChange={e => set('sdrValue', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500" />
          </div>
        </div>
        <div className="grid grid-cols-5 gap-6 mb-5 items-end">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Status <span className="text-red-500">*</span></label>
            <SearchableSelect value={form.status} onChange={e => set('status', e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Status</option>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </SearchableSelect>
          </div>
          <div>
            <button onClick={handleSubmit} disabled={loading}
              className="px-8 py-2 text-white font-medium rounded text-sm disabled:opacity-50"
              style={{ background: '#0a2d5e' }}>
              {loading ? 'Saving...' : 'SUBMIT'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
