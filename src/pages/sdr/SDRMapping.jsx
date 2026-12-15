import SearchableSelect from '../../components/SearchableSelect'
import BulkUploadUI from '../../components/BulkUploadUI'
import { useState, useEffect, useMemo } from 'react'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'
import { useAuth } from '../../context/AuthContext'

const TABS = [
  { id: 'group_symptom', label: '1. Product Group → Symptom' },
  { id: 'symptom_defect', label: '2. Symptom → Defect' },
  { id: 'defect_repair', label: '3. Defect → Repair' },
]

export default function SDRMapping() {
  const { user } = useAuth()
  const { categories, allGroups, getGroups } = useProductData()
  const [activeTab, setActiveTab] = useState('group_symptom')
  const [mappings, setMappings] = useState([])
  const [sdrItems, setSdrItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')

  const [gsForm, setGsForm] = useState({ productCategory: '', productGroup: '', symptomCode: '', symptom: '' })
  const [sdForm, setSdForm] = useState({ symptomCode: '', symptom: '', defectCode: '', defect: '' })
  const [drForm, setDrForm] = useState({ defectCode: '', defect: '', repairCode: '', repair: '' })

  const loadData = async () => {
    setLoading(true)
    try {
      const [mapList, sdrList] = await Promise.all([
        api.sdrMappings.list(),
        api.sdr.list().catch(() => []),
      ])
      setMappings(mapList)
      setSdrItems(sdrList.filter(s => !s.status || s.status === 'Active'))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const groupOptions = useMemo(() => {
    if (gsForm.productCategory) return getGroups(gsForm.productCategory)
    return allGroups
  }, [gsForm.productCategory, allGroups, getGroups])

  const symptomSuggestions = useMemo(() => {
    const fromSdr = sdrItems.filter(s => s.sdrType === 'Symptom').map(s => s.sdrValue)
    const fromMap = mappings.map(m => m.symptom)
    return Array.from(new Set([...fromSdr, ...fromMap].filter(Boolean))).sort()
  }, [sdrItems, mappings])

  const defectSuggestions = useMemo(() => {
    const fromSdr = sdrItems.filter(s => s.sdrType === 'Defect').map(s => s.sdrValue)
    const fromMap = mappings.map(m => m.defect)
    return Array.from(new Set([...fromSdr, ...fromMap].filter(Boolean))).sort()
  }, [sdrItems, mappings])

  const repairSuggestions = useMemo(() => {
    const fromSdr = sdrItems.filter(s => s.sdrType === 'Repair').map(s => s.sdrValue)
    const fromMap = mappings.map(m => m.repair)
    return Array.from(new Set([...fromSdr, ...fromMap].filter(Boolean))).sort()
  }, [sdrItems, mappings])

  const findSdrCode = (type, value) =>
    sdrItems.find(s => s.sdrType === type && s.sdrValue === value)?.sdrCode || ''

  const saveRow = async (row, resetFn) => {
    setSaving(true)
    setMessage('')
    try {
      const res = await api.sdrMappings.bulk([{ ...row, status: 'Active' }])
      setMessage(res?.count === 0 ? 'This mapping already exists.' : 'Mapping saved successfully!')
      resetFn()
      await loadData()
    } catch (err) {
      alert(err.message || 'Failed to save mapping')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this SDR mapping?')) return
    try {
      await api.sdrMappings.delete(id)
      await loadData()
    } catch (err) {
      alert(err.message || 'Failed to delete mapping')
    }
  }

  const tabMappings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return mappings.filter(m => {
      const mType = m.mappingType || 'combined'
      if (mType !== activeTab && mType !== 'combined') return false
      if (!q) return true
      return (
        (m.productCategory || '').toLowerCase().includes(q) ||
        (m.productGroup || '').toLowerCase().includes(q) ||
        (m.symptomCode || '').toLowerCase().includes(q) ||
        (m.symptom || '').toLowerCase().includes(q) ||
        (m.defectCode || '').toLowerCase().includes(q) ||
        (m.defect || '').toLowerCase().includes(q) ||
        (m.repairCode || '').toLowerCase().includes(q) ||
        (m.repair || '').toLowerCase().includes(q)
      )
    })
  }, [mappings, activeTab, search])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg text-blue-800 font-semibold">SDR Mapping</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Separate mappings &amp; bulk upload templates for Product Group &rarr; Symptom, Symptom &rarr; Defect, and Defect &rarr; Repair
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => { setActiveTab(tab.id); setMessage(''); setSearch('') }}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              activeTab === tab.id
                ? 'bg-[#0a2d5e] text-white border-[#0a2d5e]'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded shadow p-6">
        {activeTab === 'group_symptom' && (
          <>
            <BulkUploadUI
              type="sdrMappings"
              templateName="sdr_group_to_symptom"
              fields={['productCategory', 'productGroup', 'symptomCode', 'symptom', 'status']}
              templateNote="Map Product Group -> Symptom Code & Symptom (status: Active)"
              onComplete={loadData}
            />
            {message && (
              <div className="mb-4 px-4 py-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                {message}
              </div>
            )}
            <form
              onSubmit={e => {
                e.preventDefault()
                if (!gsForm.productGroup || !gsForm.symptom.trim()) {
                  alert('Product Group and Symptom are required.'); return
                }
                saveRow(
                  {
                    mappingType: 'group_symptom',
                    productCategory: gsForm.productCategory,
                    productGroup: gsForm.productGroup,
                    symptomCode: gsForm.symptomCode.trim(),
                    symptom: gsForm.symptom.trim(),
                  },
                  () => setGsForm(f => ({ ...f, symptomCode: '', symptom: '' }))
                )
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
            >
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Product Category</label>
                <SearchableSelect
                  value={gsForm.productCategory}
                  onChange={e => setGsForm(f => ({ ...f, productCategory: e.target.value, productGroup: '' }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
                >
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Product Group <span className="text-red-500">*</span></label>
                <SearchableSelect
                  required
                  value={gsForm.productGroup}
                  onChange={e => setGsForm(f => ({ ...f, productGroup: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
                >
                  <option value="">Select Product Group</option>
                  {groupOptions.map(g => (
                    <option key={g._id} value={g.name}>
                      {g.name}{!gsForm.productCategory && g.category ? ` (${g.category})` : ''}
                    </option>
                  ))}
                </SearchableSelect>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Symptom Code</label>
                <input
                  type="text"
                  value={gsForm.symptomCode}
                  onChange={e => setGsForm(f => ({ ...f, symptomCode: e.target.value }))}
                  placeholder="e.g. SYM-01"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Symptom <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  list="sdr-symptom-list"
                  value={gsForm.symptom}
                  onChange={e => {
                    const val = e.target.value
                    const code = findSdrCode('Symptom', val)
                    setGsForm(f => ({ ...f, symptom: val, symptomCode: code || f.symptomCode }))
                  }}
                  placeholder="e.g. Leakage"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
                <datalist id="sdr-symptom-list">
                  {symptomSuggestions.map(s => <option key={s} value={s} />)}
                </datalist>
              </div>
              <div>
                <button type="submit" disabled={saving} style={{ background: '#0a2d5e' }}
                  className="px-5 py-2 text-white text-sm font-medium rounded disabled:opacity-50 w-full">
                  {saving ? 'Saving...' : 'Map Group → Symptom'}
                </button>
              </div>
            </form>
          </>
        )}

        {activeTab === 'symptom_defect' && (
          <>
            <BulkUploadUI
              type="sdrMappings"
              templateName="sdr_symptom_to_defect"
              fields={['symptomCode', 'symptom', 'defectCode', 'defect', 'status']}
              templateNote="Map Symptom Code & Symptom -> Defect Code & Defect (status: Active)"
              onComplete={loadData}
            />
            {message && (
              <div className="mb-4 px-4 py-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                {message}
              </div>
            )}
            <form
              onSubmit={e => {
                e.preventDefault()
                if (!sdForm.symptom.trim() || !sdForm.defect.trim()) {
                  alert('Symptom and Defect are required.'); return
                }
                saveRow(
                  {
                    mappingType: 'symptom_defect',
                    symptomCode: sdForm.symptomCode.trim(),
                    symptom: sdForm.symptom.trim(),
                    defectCode: sdForm.defectCode.trim(),
                    defect: sdForm.defect.trim(),
                  },
                  () => setSdForm(f => ({ ...f, defectCode: '', defect: '' }))
                )
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
            >
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Symptom Code</label>
                <input
                  type="text"
                  value={sdForm.symptomCode}
                  onChange={e => setSdForm(f => ({ ...f, symptomCode: e.target.value }))}
                  placeholder="e.g. SYM-01"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Symptom <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  list="sdr-symptom-list-2"
                  value={sdForm.symptom}
                  onChange={e => {
                    const val = e.target.value
                    const code = findSdrCode('Symptom', val)
                    setSdForm(f => ({ ...f, symptom: val, symptomCode: code || f.symptomCode }))
                  }}
                  placeholder="Select or type Symptom"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
                <datalist id="sdr-symptom-list-2">
                  {symptomSuggestions.map(s => <option key={s} value={s} />)}
                </datalist>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Defect Code</label>
                <input
                  type="text"
                  value={sdForm.defectCode}
                  onChange={e => setSdForm(f => ({ ...f, defectCode: e.target.value }))}
                  placeholder="e.g. DEF-01"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Defect <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  list="sdr-defect-list"
                  value={sdForm.defect}
                  onChange={e => {
                    const val = e.target.value
                    const code = findSdrCode('Defect', val)
                    setSdForm(f => ({ ...f, defect: val, defectCode: code || f.defectCode }))
                  }}
                  placeholder="e.g. Cartridge Fail"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
                <datalist id="sdr-defect-list">
                  {defectSuggestions.map(d => <option key={d} value={d} />)}
                </datalist>
              </div>
              <div>
                <button type="submit" disabled={saving} style={{ background: '#0a2d5e' }}
                  className="px-5 py-2 text-white text-sm font-medium rounded disabled:opacity-50 w-full">
                  {saving ? 'Saving...' : 'Map Symptom → Defect'}
                </button>
              </div>
            </form>
          </>
        )}

        {activeTab === 'defect_repair' && (
          <>
            <BulkUploadUI
              type="sdrMappings"
              templateName="sdr_defect_to_repair"
              fields={['defectCode', 'defect', 'repairCode', 'repair', 'status']}
              templateNote="Map Defect Code & Defect -> Repair Code & Repair (status: Active)"
              onComplete={loadData}
            />
            {message && (
              <div className="mb-4 px-4 py-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                {message}
              </div>
            )}
            <form
              onSubmit={e => {
                e.preventDefault()
                if (!drForm.defect.trim() || !drForm.repair.trim()) {
                  alert('Defect and Repair are required.'); return
                }
                saveRow(
                  {
                    mappingType: 'defect_repair',
                    defectCode: drForm.defectCode.trim(),
                    defect: drForm.defect.trim(),
                    repairCode: drForm.repairCode.trim(),
                    repair: drForm.repair.trim(),
                  },
                  () => setDrForm(f => ({ ...f, repairCode: '', repair: '' }))
                )
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
            >
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Defect Code</label>
                <input
                  type="text"
                  value={drForm.defectCode}
                  onChange={e => setDrForm(f => ({ ...f, defectCode: e.target.value }))}
                  placeholder="e.g. DEF-01"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Defect <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  list="sdr-defect-list-2"
                  value={drForm.defect}
                  onChange={e => {
                    const val = e.target.value
                    const code = findSdrCode('Defect', val)
                    setDrForm(f => ({ ...f, defect: val, defectCode: code || f.defectCode }))
                  }}
                  placeholder="Select or type Defect"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
                <datalist id="sdr-defect-list-2">
                  {defectSuggestions.map(d => <option key={d} value={d} />)}
                </datalist>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Repair Code</label>
                <input
                  type="text"
                  value={drForm.repairCode}
                  onChange={e => setDrForm(f => ({ ...f, repairCode: e.target.value }))}
                  placeholder="e.g. REP-01"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-600 font-medium">Repair <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  list="sdr-repair-list"
                  value={drForm.repair}
                  onChange={e => {
                    const val = e.target.value
                    const code = findSdrCode('Repair', val)
                    setDrForm(f => ({ ...f, repair: val, repairCode: code || f.repairCode }))
                  }}
                  placeholder="e.g. Replace Cartridge"
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                />
                <datalist id="sdr-repair-list">
                  {repairSuggestions.map(r => <option key={r} value={r} />)}
                </datalist>
              </div>
              <div>
                <button type="submit" disabled={saving} style={{ background: '#0a2d5e' }}
                  className="px-5 py-2 text-white text-sm font-medium rounded disabled:opacity-50 w-full">
                  {saving ? 'Saving...' : 'Map Defect → Repair'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* Mappings Table */}
      <div className="bg-white rounded shadow">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <span className="font-semibold text-gray-700 text-sm">
            {TABS.find(t => t.id === activeTab)?.label} : {tabMappings.length}
          </span>
          <input
            type="text"
            placeholder="Search mappings..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1 text-sm w-56"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-xs font-semibold text-gray-600">
                <th className="py-2.5 px-3">#</th>
                {activeTab === 'group_symptom' && (
                  <>
                    <th className="py-2.5 px-3">Product Category</th>
                    <th className="py-2.5 px-3">Product Group</th>
                    <th className="py-2.5 px-3">Symptom Code</th>
                    <th className="py-2.5 px-3">Symptom</th>
                  </>
                )}
                {activeTab === 'symptom_defect' && (
                  <>
                    <th className="py-2.5 px-3">Symptom Code</th>
                    <th className="py-2.5 px-3">Symptom</th>
                    <th className="py-2.5 px-3">Defect Code</th>
                    <th className="py-2.5 px-3">Defect</th>
                  </>
                )}
                {activeTab === 'defect_repair' && (
                  <>
                    <th className="py-2.5 px-3">Defect Code</th>
                    <th className="py-2.5 px-3">Defect</th>
                    <th className="py-2.5 px-3">Repair Code</th>
                    <th className="py-2.5 px-3">Repair</th>
                  </>
                )}
                <th className="py-2.5 px-3">Status</th>
                {user?.userType === 'Admin' && <th className="py-2.5 px-3 text-center">Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-6 text-gray-400">Loading mappings...</td></tr>
              ) : tabMappings.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-6 text-gray-400">No mappings found</td></tr>
              ) : (
                tabMappings.map((m, idx) => (
                  <tr key={m._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-3 text-gray-500">{idx + 1}</td>
                    {activeTab === 'group_symptom' && (
                      <>
                        <td className="py-2 px-3 text-gray-600">{m.productCategory || '-'}</td>
                        <td className="py-2 px-3 font-medium text-gray-800">{m.productGroup || '-'}</td>
                        <td className="py-2 px-3 text-indigo-700 font-medium whitespace-nowrap">{m.symptomCode || '-'}</td>
                        <td className="py-2 px-3 text-blue-700 font-medium">{m.symptom || '-'}</td>
                      </>
                    )}
                    {activeTab === 'symptom_defect' && (
                      <>
                        <td className="py-2 px-3 text-indigo-700 font-medium whitespace-nowrap">{m.symptomCode || '-'}</td>
                        <td className="py-2 px-3 text-blue-700 font-medium">{m.symptom || '-'}</td>
                        <td className="py-2 px-3 text-indigo-700 font-medium whitespace-nowrap">{m.defectCode || '-'}</td>
                        <td className="py-2 px-3 text-gray-800 font-medium">{m.defect || '-'}</td>
                      </>
                    )}
                    {activeTab === 'defect_repair' && (
                      <>
                        <td className="py-2 px-3 text-indigo-700 font-medium whitespace-nowrap">{m.defectCode || '-'}</td>
                        <td className="py-2 px-3 text-gray-800 font-medium">{m.defect || '-'}</td>
                        <td className="py-2 px-3 text-indigo-700 font-medium whitespace-nowrap">{m.repairCode || '-'}</td>
                        <td className="py-2 px-3 text-emerald-700 font-medium">{m.repair || '-'}</td>
                      </>
                    )}
                    <td className="py-2 px-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        {m.status || 'Active'}
                      </span>
                    </td>
                    {user?.userType === 'Admin' && (
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleDelete(m._id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    )}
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
