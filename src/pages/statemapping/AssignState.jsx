import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

const ALL_STATES = [
  'Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1',
  'Uttarakhand','West Bengal','Arunachal Pradesh','Meghalaya','Nagaland',
  'Rest of Maharashtra','Uttar Pradesh West','Uttar Pradesh East 2','Nepal',
  'Manipur','Mizoram','Pondicherry','Sikkim','Tripura','Daman and Diu','Dadra and Nagar Hav','Vidarbha',
]

export default function AssignState() {
  const navigate = useNavigate()
  const [zones, setZones] = useState([])
  const [branches, setBranches] = useState([])
  const [users, setUsers] = useState([])
  const [loadingData, setLoadingData] = useState(true)

  // Section 1: Create Zone
  const [zoneName, setZoneName] = useState('')
  const [zoneCode, setZoneCode] = useState('')
  const [savingZone, setSavingZone] = useState(false)

  // Section 2: Create Branch (Zone -> Multiple States)
  const [branchZoneId, setBranchZoneId] = useState('')
  const [branchName, setBranchName] = useState('')
  const [branchCode, setBranchCode] = useState('')
  const [branchStates, setBranchStates] = useState([])
  const [branchStateSearch, setBranchStateSearch] = useState('')
  const [savingBranch, setSavingBranch] = useState(false)

  // Section 3: Assign Hierarchy (Branch -> State -> Coordinator -> Technicians)
  const [selectedBranchId, setSelectedBranchId] = useState('')
  const [selectedState, setSelectedState] = useState('')
  const [selectedCoordinators, setSelectedCoordinators] = useState([])
  const [coordTechMap, setCoordTechMap] = useState({}) // { [coordName]: [techName, ...] }
  const [coordSearch, setCoordSearch] = useState('')
  const [techSearch, setTechSearch] = useState('')
  const [savingMapping, setSavingMapping] = useState(false)

  const loadAll = async () => {
    setLoadingData(true)
    try {
      const [zList, bList, uList] = await Promise.all([
        api.zones.list().catch(() => []),
        api.branches.list().catch(() => []),
        api.users.list().catch(() => []),
      ])
      setZones(zList)
      setBranches(bList)
      setUsers(uList)
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const coordinators = useMemo(
    () => users.filter(u => u.userType === 'Coordinator' && (u.name || '').toLowerCase().includes(coordSearch.toLowerCase())),
    [users, coordSearch]
  )
  const technicians = useMemo(
    () => users.filter(u => u.userType === 'Technician' && (u.name || '').toLowerCase().includes(techSearch.toLowerCase())),
    [users, techSearch]
  )

  const selectedBranch = branches.find(b => b._id === selectedBranchId)
  const availableStatesForBranch = selectedBranch?.states?.length ? selectedBranch.states : ALL_STATES

  // Zone handlers
  const handleCreateZone = async (e) => {
    e.preventDefault()
    if (!zoneName.trim()) return
    setSavingZone(true)
    try {
      await api.zones.create({ name: zoneName.trim(), code: zoneCode.trim() })
      setZoneName('')
      setZoneCode('')
      await loadAll()
    } catch (err) {
      alert(err.message || 'Failed to create zone')
    } finally {
      setSavingZone(false)
    }
  }

  const handleDeleteZone = async (z) => {
    if (!window.confirm(`Delete zone "${z.name}"?`)) return
    try {
      await api.zones.delete(z._id)
      await loadAll()
    } catch (err) {
      alert(err.message)
    }
  }

  // Branch handlers
  const toggleBranchState = (st) => {
    setBranchStates(prev => (prev.includes(st) ? prev.filter(s => s !== st) : [...prev, st]))
  }

  const handleCreateBranch = async (e) => {
    e.preventDefault()
    if (!branchZoneId || !branchName.trim() || branchStates.length === 0) {
      alert('Please select a Zone, enter Branch Name, and select at least one State.')
      return
    }
    const zoneObj = zones.find(z => z._id === branchZoneId)
    setSavingBranch(true)
    try {
      await api.branches.create({
        name: branchName.trim(),
        code: branchCode.trim(),
        zoneId: branchZoneId,
        zoneName: zoneObj?.name || '',
        states: branchStates,
      })
      setBranchName('')
      setBranchCode('')
      setBranchStates([])
      await loadAll()
    } catch (err) {
      alert(err.message || 'Failed to create branch')
    } finally {
      setSavingBranch(false)
    }
  }

  const handleDeleteBranch = async (b) => {
    if (!window.confirm(`Delete branch "${b.name}"?`)) return
    try {
      await api.branches.delete(b._id)
      await loadAll()
    } catch (err) {
      alert(err.message)
    }
  }

  // Mapping handlers
  const toggleCoordinator = (coordName) => {
    setSelectedCoordinators(prev => {
      const exists = prev.includes(coordName)
      if (exists) {
        return prev.filter(c => c !== coordName)
      }
      return [...prev, coordName]
    })
  }

  const toggleTechForCoord = (coordName, techName) => {
    setCoordTechMap(prev => {
      const cur = prev[coordName] || []
      const next = cur.includes(techName) ? cur.filter(t => t !== techName) : [...cur, techName]
      return { ...prev, [coordName]: next }
    })
  }

  const handleSubmitMapping = async () => {
    if (!selectedBranchId || !selectedState || selectedCoordinators.length === 0) {
      alert('Please select Branch, State, and at least one Coordinator.')
      return
    }
    const cleanedMap = {}
    const allTechs = new Set()
    for (const c of selectedCoordinators) {
      const list = coordTechMap[c] || []
      cleanedMap[c] = list
      for (const t of list) allTechs.add(t)
    }
    if (allTechs.size === 0) {
      alert('Please assign at least one Technician under a selected Coordinator.')
      return
    }

    setSavingMapping(true)
    try {
      await api.stateMapping.create({
        zoneId: selectedBranch?.zoneId || '',
        zoneName: selectedBranch?.zoneName || '',
        branchId: selectedBranchId,
        branchName: selectedBranch?.name || '',
        state: selectedState,
        coordinator: selectedCoordinators,
        technician: Array.from(allTechs),
        coordinatorTechnicians: cleanedMap,
      })
      alert(`Hierarchy mapping for "${selectedState}" (${selectedBranch?.name}) saved!`)
      setSelectedState('')
      setSelectedCoordinators([])
      setCoordTechMap({})
    } catch (err) {
      alert(err.message || 'Failed to save mapping')
    } finally {
      setSavingMapping(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">Zone, Branch &amp; State Hierarchy</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create Zones → Branches (with multiple States) → State → Coordinator → Technicians
          </p>
        </div>
        <button
          onClick={() => navigate('/assigned-state-list')}
          className="px-4 py-2 border border-slate-300 bg-white text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
        >
          View Assigned State List
        </button>
      </div>

      {/* Step 1 & 2: Create Zone & Create Branch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Zone */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-800 border-b border-slate-100 pb-2">
            1. Create Zone
          </h2>
          <form onSubmit={handleCreateZone} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Zone Name *</label>
              <input
                type="text"
                required
                value={zoneName}
                onChange={e => setZoneName(e.target.value)}
                placeholder="e.g. North Zone"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Zone Code</label>
              <input
                type="text"
                value={zoneCode}
                onChange={e => setZoneCode(e.target.value)}
                placeholder="e.g. NZ"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={savingZone}
              style={{ background: '#0a2d5e' }}
              className="px-4 py-2 text-white text-sm font-medium rounded-lg disabled:opacity-60"
            >
              {savingZone ? 'Saving...' : '+ Add Zone'}
            </button>
          </form>

          <div className="border border-slate-100 rounded-lg max-h-44 overflow-y-auto">
            {loadingData ? (
              <div className="p-3 text-xs text-slate-400">Loading zones...</div>
            ) : zones.length === 0 ? (
              <div className="p-3 text-xs text-slate-400">No zones created yet.</div>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left py-2 px-3">Zone Name</th>
                    <th className="text-left py-2 px-3">Code</th>
                    <th className="text-right py-2 px-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map(z => (
                    <tr key={z._id} className="border-t border-slate-100">
                      <td className="py-2 px-3 font-medium text-slate-800">{z.name}</td>
                      <td className="py-2 px-3 text-slate-500">{z.code || '—'}</td>
                      <td className="py-2 px-3 text-right">
                        <button type="button" onClick={() => handleDeleteZone(z)} className="text-red-600 hover:underline">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Create Branch */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-800 border-b border-slate-100 pb-2">
            2. Create Branch (Under Zone, Multiple States)
          </h2>
          <form onSubmit={handleCreateBranch} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Zone *</label>
                <SearchableSelect
                  required
                  value={branchZoneId}
                  onChange={e => setBranchZoneId(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select Zone</option>
                  {zones.map(z => (
                    <option key={z._id} value={z._id}>{z.name}</option>
                  ))}
                </SearchableSelect>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Branch Name *</label>
                <input
                  type="text"
                  required
                  value={branchName}
                  onChange={e => setBranchName(e.target.value)}
                  placeholder="e.g. Delhi NCR Branch"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Branch Code</label>
                <input
                  type="text"
                  value={branchCode}
                  onChange={e => setBranchCode(e.target.value)}
                  placeholder="e.g. DEL-01"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600">
                  Assign States to Branch ({branchStates.length} selected) *
                </label>
                <input
                  type="text"
                  value={branchStateSearch}
                  onChange={e => setBranchStateSearch(e.target.value)}
                  placeholder="Search state..."
                  className="border border-slate-200 rounded px-2 py-1 text-xs w-36 bg-white"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-32 overflow-y-auto p-2.5 border border-slate-200 rounded-lg bg-slate-50/50">
                {ALL_STATES.filter(s => s.toLowerCase().includes(branchStateSearch.toLowerCase())).map(s => (
                  <label key={s} className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={branchStates.includes(s)}
                      onChange={() => toggleBranchState(s)}
                      className="w-3.5 h-3.5 accent-[#0a2d5e]"
                    />
                    <span className="truncate">{s}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingBranch}
              style={{ background: '#0a2d5e' }}
              className="px-4 py-2 text-white text-sm font-medium rounded-lg disabled:opacity-60"
            >
              {savingBranch ? 'Saving...' : '+ Add Branch'}
            </button>
          </form>

          <div className="border border-slate-100 rounded-lg max-h-40 overflow-y-auto">
            {branches.length === 0 ? (
              <div className="p-3 text-xs text-slate-400">No branches created yet.</div>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left py-2 px-3">Branch</th>
                    <th className="text-left py-2 px-3">Zone</th>
                    <th className="text-left py-2 px-3">States</th>
                    <th className="text-right py-2 px-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map(b => (
                    <tr key={b._id} className="border-t border-slate-100">
                      <td className="py-2 px-3 font-medium text-slate-800">{b.name}</td>
                      <td className="py-2 px-3 text-slate-600">{b.zoneName || '—'}</td>
                      <td className="py-2 px-3 text-slate-600">{(b.states || []).join(', ')}</td>
                      <td className="py-2 px-3 text-right">
                        <button type="button" onClick={() => handleDeleteBranch(b)} className="text-red-600 hover:underline">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Step 3: Assign Hierarchy: Branch -> State -> Coordinator -> Technicians */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <h2 className="text-base font-semibold text-slate-800 pb-3 border-b border-slate-100">
          3. Assign Hierarchy (Branch → State → Coordinator → Technicians)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">1. Select Branch *</label>
            <SearchableSelect
              value={selectedBranchId}
              onChange={e => {
                setSelectedBranchId(e.target.value)
                setSelectedState('')
              }}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">Select Branch</option>
              {branches.map(b => (
                <option key={b._id} value={b._id}>
                  {b.name} ({b.zoneName || 'No Zone'})
                </option>
              ))}
            </SearchableSelect>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">Zone (Auto-selected)</label>
            <input
              type="text"
              readOnly
              value={selectedBranch?.zoneName || '—'}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-600 w-full"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">2. Select State *</label>
            <SearchableSelect
              value={selectedState}
              disabled={!selectedBranchId}
              onChange={e => setSelectedState(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">{selectedBranchId ? 'Select State' : '— Select Branch First —'}</option>
              {availableStatesForBranch.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </SearchableSelect>
          </div>
        </div>

        {/* 3. Coordinators & 4. Technicians under each Coordinator */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                3. Select Coordinators under State *
              </label>
              <input
                type="text"
                placeholder="Search coordinator..."
                value={coordSearch}
                onChange={e => setCoordSearch(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg w-40 bg-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto p-3 border border-slate-200 rounded-xl bg-slate-50/50">
              {coordinators.length === 0 ? (
                <p className="text-xs text-slate-400 col-span-2">No coordinators found</p>
              ) : (
                coordinators.map(u => (
                  <label
                    key={u._id}
                    className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${
                      selectedCoordinators.includes(u.name)
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-white border-transparent hover:border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedCoordinators.includes(u.name)}
                      onChange={() => toggleCoordinator(u.name)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span className="text-sm text-slate-700">{u.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                4. Assign Technicians Under Each Coordinator *
              </label>
              <input
                type="text"
                placeholder="Search technician..."
                value={techSearch}
                onChange={e => setTechSearch(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg w-40 bg-white"
              />
            </div>
            <div className="max-h-64 overflow-y-auto p-3 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3">
              {selectedCoordinators.length === 0 ? (
                <p className="text-xs text-slate-400">Select one or more Coordinators on the left first.</p>
              ) : (
                selectedCoordinators.map(coordName => {
                  const assignedList = coordTechMap[coordName] || []
                  return (
                    <div key={coordName} className="bg-white border border-slate-200 rounded-lg p-3">
                      <div className="text-xs font-bold text-[#0a2d5e] mb-2">
                        Coordinator: {coordName} ({assignedList.length} technicians)
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {technicians.length === 0 ? (
                          <span className="text-xs text-slate-400 col-span-2">No technicians found</span>
                        ) : (
                          technicians.map(t => (
                            <label key={t._id} className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={assignedList.includes(t.name)}
                                onChange={() => toggleTechForCoord(coordName, t.name)}
                                className="w-3.5 h-3.5 accent-blue-600"
                              />
                              <span className="truncate">{t.name}</span>
                            </label>
                          ))
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={handleSubmitMapping}
            disabled={savingMapping}
            style={{ background: '#0a2d5e' }}
            className="px-8 py-2.5 text-white font-semibold rounded-lg text-sm disabled:opacity-50"
          >
            {savingMapping ? 'Saving...' : 'SUBMIT HIERARCHY MAPPING'}
          </button>
        </div>
      </div>
    </div>
  )
}
