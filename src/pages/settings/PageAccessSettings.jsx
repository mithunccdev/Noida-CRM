import { useState, useEffect, useMemo } from 'react'
import { api } from '../../lib/api'
import { APP_PAGES, USER_TYPES, buildDefaultPageMap } from '../../lib/permissions'
import SearchableSelect from '../../components/SearchableSelect'

const EDITABLE_ROLES = USER_TYPES.filter(r => r !== 'Admin')

export default function PageAccessSettings() {
  const [scope, setScope] = useState('role') // 'role' | 'user'
  const [selectedRole, setSelectedRole] = useState(EDITABLE_ROLES[0] || 'Technician')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [users, setUsers] = useState([])
  const [savedConfigs, setSavedConfigs] = useState([])
  const [pageMap, setPageMap] = useState(() => buildDefaultPageMap(EDITABLE_ROLES[0] || 'Technician'))
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadData = async () => {
    setLoading(true)
    try {
      const [configs, userList] = await Promise.all([
        api.settings.getPageAccess(),
        api.users.list(),
      ])
      setSavedConfigs(configs)
      const nonAdminUsers = userList.filter(u => u.userType !== 'Admin')
      setUsers(nonAdminUsers)
      if (!selectedUserId && nonAdminUsers.length > 0) {
        setSelectedUserId(nonAdminUsers[0]._id)
      }
    } catch (err) {
      setError(err.message || 'Failed to load settings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Recompute working pageMap whenever scope, target, or savedConfigs change
  useEffect(() => {
    setMessage('')
    setError('')
    if (scope === 'role') {
      const roleCfg = savedConfigs.find(c => c.scope === 'role' && c.target === selectedRole)
      const defaults = buildDefaultPageMap(selectedRole)
      setPageMap(roleCfg ? { ...defaults, ...roleCfg.pages } : defaults)
    } else if (selectedUserId) {
      const targetUser = users.find(u => u._id === selectedUserId)
      const baseRole = targetUser?.userType || 'ViewOnly'
      const defaults = buildDefaultPageMap(baseRole)
      const roleCfg = savedConfigs.find(c => c.scope === 'role' && c.target === baseRole)
      const userCfg = savedConfigs.find(c => c.scope === 'user' && c.target === selectedUserId)
      setPageMap({
        ...defaults,
        ...(roleCfg?.pages || {}),
        ...(userCfg?.pages || {}),
      })
    }
  }, [scope, selectedRole, selectedUserId, savedConfigs, users])

  const targetId = scope === 'role' ? selectedRole : selectedUserId
  const hasCustomOverride = savedConfigs.some(c => c.scope === scope && c.target === targetId)

  const toggleView = (path) => {
    setPageMap(prev => {
      const cur = prev[path] || { view: false, edit: false }
      const nextView = !cur.view
      return {
        ...prev,
        [path]: { view: nextView, edit: nextView ? cur.edit : false },
      }
    })
  }

  const toggleEdit = (path) => {
    setPageMap(prev => {
      const cur = prev[path] || { view: false, edit: false }
      const nextEdit = !cur.edit
      return {
        ...prev,
        [path]: { view: nextEdit ? true : cur.view, edit: nextEdit },
      }
    })
  }

  const setAll = (viewVal, editVal) => {
    const next = {}
    for (const p of APP_PAGES) {
      next[p.path] = { view: viewVal, edit: editVal }
    }
    setPageMap(next)
  }

  const handleSave = async () => {
    if (!targetId) {
      setError('Please select a role or user first.')
      return
    }
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await api.settings.savePageAccess({
        scope,
        target: targetId,
        pages: pageMap,
      })
      await loadData()
      setMessage('Page access settings saved! Users will see updated permissions on their next refresh/login.')
    } catch (err) {
      setError(err.message || 'Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!targetId) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await api.settings.resetPageAccess(scope, targetId)
      await loadData()
      setMessage('Reset to default permissions.')
    } catch (err) {
      setError(err.message || 'Failed to reset permissions.')
    } finally {
      setSaving(false)
    }
  }

  const groupedPages = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = APP_PAGES.filter(p =>
      !q || p.label.toLowerCase().includes(q) || p.group.toLowerCase().includes(q) || p.path.toLowerCase().includes(q)
    )
    const groups = {}
    for (const p of filtered) {
      if (!groups[p.group]) groups[p.group] = []
      groups[p.group].push(p)
    }
    return groups
  }, [search])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">Page Access Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admin-only control to configure which pages each role or user can View and Edit
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasCustomOverride && (
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="px-4 py-2 border border-slate-300 bg-white text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
            >
              Reset to Default
            </button>
          )}
          <button
            type="button"
            disabled={saving || !targetId}
            onClick={handleSave}
            style={{ background: '#0a2d5e' }}
            className="px-5 py-2 text-white text-sm font-medium rounded-lg disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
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

      {/* Target Selector Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1.5">Configure Access By</label>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setScope('role')}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
                  scope === 'role' ? 'bg-white text-[#0a2d5e] shadow-xs' : 'text-slate-600'
                }`}
              >
                By Role
              </button>
              <button
                type="button"
                onClick={() => setScope('user')}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
                  scope === 'user' ? 'bg-white text-[#0a2d5e] shadow-xs' : 'text-slate-600'
                }`}
              >
                By Individual User
              </button>
            </div>
          </div>

          {scope === 'role' ? (
            <div className="w-72">
              <label className="text-xs font-medium text-slate-600 block mb-1">Select Role</label>
              <SearchableSelect
                value={selectedRole}
                onChange={e => setSelectedRole(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {EDITABLE_ROLES.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </SearchableSelect>
            </div>
          ) : (
            <div className="w-80">
              <label className="text-xs font-medium text-slate-600 block mb-1">Select User</label>
              <SearchableSelect
                value={selectedUserId}
                onChange={e => setSelectedUserId(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select User</option>
                {users.map(u => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.username} · {u.userType})
                  </option>
                ))}
              </SearchableSelect>
            </div>
          )}

          <div className="w-60">
            <label className="text-xs font-medium text-slate-600 block mb-1">Filter Pages</label>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search page or route..."
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setAll(true, false)}
              className="px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg"
            >
              All View Only
            </button>
            <button
              type="button"
              onClick={() => setAll(true, true)}
              className="px-3 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg"
            >
              All View + Edit
            </button>
            <button
              type="button"
              onClick={() => setAll(false, false)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg"
            >
              Clear All
            </button>
          </div>
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading page access settings...</div>
        ) : scope === 'user' && !selectedUserId ? (
          <div className="p-8 text-center text-sm text-slate-400">No non-Admin users available to configure.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="text-left py-3 px-4 text-xs">Module</th>
                  <th className="text-left py-3 px-4 text-xs">Page</th>
                  <th className="text-left py-3 px-4 text-xs">Route</th>
                  <th className="text-center py-3 px-4 text-xs w-28">Can View</th>
                  <th className="text-center py-3 px-4 text-xs w-28">Can Edit</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(groupedPages).map(([group, pages]) =>
                  pages.map((page, idx) => {
                    const perm = pageMap[page.path] || { view: false, edit: false }
                    return (
                      <tr key={page.path} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-700">
                          {idx === 0 ? group : ''}
                        </td>
                        <td className="py-2.5 px-4 text-slate-800 font-medium">{page.label}</td>
                        <td className="py-2.5 px-4 text-xs text-slate-500 font-mono">{page.path}</td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={!!perm.view}
                            onChange={() => toggleView(page.path)}
                            className="w-4 h-4 accent-[#0a2d5e] cursor-pointer"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={!!perm.edit}
                            onChange={() => toggleEdit(page.path)}
                            className="w-4 h-4 accent-emerald-600 cursor-pointer"
                          />
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
