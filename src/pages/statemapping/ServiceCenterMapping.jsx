import { useState, useEffect, useMemo } from 'react'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import SearchableSelect from '../../components/SearchableSelect'

export default function ServiceCenterMapping() {
  const { user } = useAuth()
  const isServiceCenterUser = user?.userType === 'Service Center'

  const [serviceCenters, setServiceCenters] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [mappings, setMappings] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedScId, setSelectedScId] = useState('')
  const [selectedTechs, setSelectedTechs] = useState([])
  const [techSearch, setTechSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadAll = async () => {
    setLoading(true)
    try {
      const [uList, mList] = await Promise.all([
        api.users.list().catch(() => []),
        api.serviceCenterMappings.list().catch(() => []),
      ])
      const scUsers = uList.filter(u => u.userType === 'Service Center')
      const techUsers = uList.filter(u => u.userType === 'Technician')
      setServiceCenters(scUsers)
      setTechnicians(techUsers)
      setMappings(mList)

      if (isServiceCenterUser) {
        const own = scUsers.find(s => s._id === user?.id || s.username === user?.username)
        if (own) setSelectedScId(own._id)
      } else if (!selectedScId && scUsers.length > 0) {
        setSelectedScId(scUsers[0]._id)
      }
    } catch (err) {
      setError(err.message || 'Failed to load service center mappings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  // Sync selectedTechs when selectedScId or mappings change
  useEffect(() => {
    if (!selectedScId) {
      setSelectedTechs([])
      return
    }
    const existing = mappings.find(m => m.serviceCenterId === selectedScId)
    setSelectedTechs(Array.isArray(existing?.technicians) ? [...existing.technicians] : [])
  }, [selectedScId, mappings])

  const filteredTechs = useMemo(() => {
    const q = techSearch.trim().toLowerCase()
    return technicians.filter(t =>
      !q || (t.name || '').toLowerCase().includes(q) || (t.username || '').toLowerCase().includes(q)
    )
  }, [technicians, techSearch])

  const toggleTech = (techName) => {
    setSelectedTechs(prev =>
      prev.includes(techName) ? prev.filter(x => x !== techName) : [...prev, techName]
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')
    if (!selectedScId) {
      setError('Please select a Service Center.')
      return
    }
    const scObj = serviceCenters.find(s => s._id === selectedScId)
    const existing = mappings.find(m => m.serviceCenterId === selectedScId)
    const payload = {
      serviceCenterId: selectedScId,
      serviceCenterName: scObj?.name || scObj?.username || '',
      serviceCenterUsername: scObj?.username || '',
      technicians: selectedTechs,
    }

    setSaving(true)
    try {
      if (existing) {
        await api.serviceCenterMappings.update(existing._id, payload)
      } else {
        await api.serviceCenterMappings.create(payload)
      }
      setMessage(`Technicians updated for Service Center "${payload.serviceCenterName}".`)
      await loadAll()
    } catch (err) {
      setError(err.message || 'Failed to save mapping.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (m) => {
    if (!window.confirm(`Remove technician mapping for "${m.serviceCenterName}"?`)) return
    try {
      await api.serviceCenterMappings.delete(m._id)
      await loadAll()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl text-slate-800 font-semibold">Service Center Technicians Mapping</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Map Technicians under each Service Center company so complaints allocated to a Service Center can be assigned to its technicians
        </p>
      </div>

      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg px-4 py-3">
          {message}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {/* Mapping Form */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-end">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">
                Service Center <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                disabled={isServiceCenterUser}
                value={selectedScId}
                onChange={e => setSelectedScId(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select Service Center</option>
                {serviceCenters.map(sc => (
                  <option key={sc._id} value={sc._id}>
                    {sc.name} ({sc.username})
                  </option>
                ))}
              </SearchableSelect>
              {!loading && serviceCenters.length === 0 && (
                <p className="text-xs text-amber-700 mt-1">
                  No users with User Type &quot;Service Center&quot; found. Create one in Add User first.
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Search Technicians</label>
              <input
                type="text"
                value={techSearch}
                onChange={e => setTechSearch(e.target.value)}
                placeholder="Filter technician name..."
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-2">
              Assign Technicians Under Service Center ({selectedTechs.length} selected)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-60 overflow-y-auto p-3 border border-slate-200 rounded-xl bg-slate-50/50">
              {filteredTechs.length === 0 ? (
                <div className="text-xs text-slate-400 col-span-full">No Technicians found.</div>
              ) : (
                filteredTechs.map(t => (
                  <label
                    key={t._id}
                    className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${
                      selectedTechs.includes(t.name)
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-white border-transparent hover:border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedTechs.includes(t.name)}
                      onChange={() => toggleTech(t.name)}
                      className="w-4 h-4 accent-[#0a2d5e]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-800 truncate">{t.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{t.username}</div>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={saving || !selectedScId}
              style={{ background: '#0a2d5e' }}
              className="px-6 py-2.5 text-white text-sm font-medium rounded-lg disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Service Center Mapping'}
            </button>
          </div>
        </form>
      </div>

      {/* Existing Mappings Table */}
      {!isServiceCenterUser && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h2 className="text-base font-semibold text-slate-800 mb-3">
            Configured Service Centers ({mappings.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2.5 px-3 text-xs">#</th>
                  <th className="text-left py-2.5 px-3 text-xs">Service Center</th>
                  <th className="text-left py-2.5 px-3 text-xs">Assigned Technicians</th>
                  <th className="text-center py-2.5 px-3 text-xs">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="text-center py-6 text-slate-400">Loading...</td></tr>
                ) : mappings.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-6 text-slate-400">No mappings configured yet.</td></tr>
                ) : (
                  mappings.map((m, idx) => (
                    <tr key={m._id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-800">{m.serviceCenterName}</div>
                        <div className="text-xs text-slate-500">{m.serviceCenterUsername}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        {(m.technicians || []).length === 0 ? (
                          <span className="text-xs text-slate-400">None</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {m.technicians.map(t => (
                              <span key={t} className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 text-xs font-medium">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedScId(m.serviceCenterId)}
                            className="text-blue-600 hover:underline text-xs font-medium"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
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
        </div>
      )}
    </div>
  )
}
