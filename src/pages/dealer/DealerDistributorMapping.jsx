import { useState, useEffect, useMemo } from 'react'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import SearchableSelect from '../../components/SearchableSelect'

export default function DealerDistributorMapping() {
  const { user } = useAuth()
  const isDistributorUser = user?.userType === 'Distributor'

  const [distributors, setDistributors] = useState([])
  const [dealers, setDealers] = useState([])
  const [mappings, setMappings] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedDistId, setSelectedDistId] = useState('')
  const [selectedDealers, setSelectedDealers] = useState([])
  const [dealerSearch, setDealerSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadAll = async () => {
    setLoading(true)
    try {
      const [uList, dList, mList] = await Promise.all([
        api.users.list().catch(() => []),
        api.dealers.list().catch(() => []),
        api.distributorMappings.list().catch(() => []),
      ])
      const distUsers = uList.filter(u => u.userType === 'Distributor')
      setDistributors(distUsers)
      setDealers(dList)
      setMappings(mList)

      if (isDistributorUser) {
        const own = distUsers.find(d => d._id === user?.id || d.username === user?.username)
        if (own) setSelectedDistId(own._id)
      } else if (!selectedDistId && distUsers.length > 0) {
        setSelectedDistId(distUsers[0]._id)
      }
    } catch (err) {
      setError(err.message || 'Failed to load distributor mappings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  useEffect(() => {
    if (!selectedDistId) {
      setSelectedDealers([])
      return
    }
    const existing = mappings.find(m => m.distributorId === selectedDistId)
    setSelectedDealers(Array.isArray(existing?.dealers) ? [...existing.dealers] : [])
  }, [selectedDistId, mappings])

  const filteredDealers = useMemo(() => {
    const q = dealerSearch.trim().toLowerCase()
    return dealers.filter(d =>
      !q ||
      (d.shopName || '').toLowerCase().includes(q) ||
      (d.city || '').toLowerCase().includes(q) ||
      (d.state || '').toLowerCase().includes(q)
    )
  }, [dealers, dealerSearch])

  const toggleDealer = (shopName) => {
    setSelectedDealers(prev =>
      prev.includes(shopName) ? prev.filter(x => x !== shopName) : [...prev, shopName]
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')
    if (!selectedDistId) {
      setError('Please select a Distributor.')
      return
    }
    const distObj = distributors.find(d => d._id === selectedDistId)
    const existing = mappings.find(m => m.distributorId === selectedDistId)
    const payload = {
      distributorId: selectedDistId,
      distributorName: distObj?.name || distObj?.username || '',
      distributorUsername: distObj?.username || '',
      dealers: selectedDealers,
    }

    setSaving(true)
    try {
      if (existing) {
        await api.distributorMappings.update(existing._id, payload)
      } else {
        await api.distributorMappings.create(payload)
      }
      setMessage(`Dealers updated for Distributor "${payload.distributorName}".`)
      await loadAll()
    } catch (err) {
      setError(err.message || 'Failed to save mapping.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (m) => {
    if (!window.confirm(`Remove dealer mapping for "${m.distributorName}"?`)) return
    try {
      await api.distributorMappings.delete(m._id)
      await loadAll()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl text-slate-800 font-semibold">Dealer – Distributor Mapping</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Assign Dealers under a Distributor so the Distributor can view Complaints and Product Replacements for those Dealers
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
                Distributor <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                disabled={isDistributorUser}
                value={selectedDistId}
                onChange={e => setSelectedDistId(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select Distributor</option>
                {distributors.map(d => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.username})
                  </option>
                ))}
              </SearchableSelect>
              {!loading && distributors.length === 0 && (
                <p className="text-xs text-amber-700 mt-1">
                  No users with User Type &quot;Distributor&quot; found. Create one in Add User first.
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Search Dealers</label>
              <input
                type="text"
                value={dealerSearch}
                onChange={e => setDealerSearch(e.target.value)}
                placeholder="Filter dealer shop, city, state..."
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-2">
              Assign Dealers Under Distributor ({selectedDealers.length} selected)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-3 border border-slate-200 rounded-xl bg-slate-50/50">
              {filteredDealers.length === 0 ? (
                <div className="text-xs text-slate-400 col-span-full">No Dealer Shops found.</div>
              ) : (
                filteredDealers.map(d => (
                  <label
                    key={d._id}
                    className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${
                      selectedDealers.includes(d.shopName)
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-white border-transparent hover:border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedDealers.includes(d.shopName)}
                      onChange={() => toggleDealer(d.shopName)}
                      className="w-4 h-4 accent-[#0a2d5e]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-800 truncate">{d.shopName}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {[d.city, d.state].filter(Boolean).join(', ') || d.mobile || '—'}
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          {!isDistributorUser && (
            <div>
              <button
                type="submit"
                disabled={saving || !selectedDistId}
                style={{ background: '#0a2d5e' }}
                className="px-6 py-2.5 text-white text-sm font-medium rounded-lg disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Distributor Mapping'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Configured Mappings Table */}
      {!isDistributorUser && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h2 className="text-base font-semibold text-slate-800 mb-3">
            Configured Distributors ({mappings.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2.5 px-3 text-xs">#</th>
                  <th className="text-left py-2.5 px-3 text-xs">Distributor</th>
                  <th className="text-left py-2.5 px-3 text-xs">Assigned Dealers</th>
                  <th className="text-center py-2.5 px-3 text-xs">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="text-center py-6 text-slate-400">Loading...</td></tr>
                ) : mappings.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-6 text-slate-400">No distributor mappings configured yet.</td></tr>
                ) : (
                  mappings.map((m, idx) => (
                    <tr key={m._id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-800">{m.distributorName}</div>
                        <div className="text-xs text-slate-500">{m.distributorUsername}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        {(m.dealers || []).length === 0 ? (
                          <span className="text-xs text-slate-400">None</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {m.dealers.map(d => (
                              <span key={d} className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 text-xs font-medium">
                                {d}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedDistId(m.distributorId)}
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
