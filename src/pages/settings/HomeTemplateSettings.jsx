import { useState, useEffect } from 'react'
import { api } from '../../lib/api'
import { USER_TYPES } from '../../lib/permissions'
import { HOME_TEMPLATES, DEFAULT_ROLE_TEMPLATES } from '../dashboard/HomeTemplates'
import SearchableSelect from '../../components/SearchableSelect'

export default function HomeTemplateSettings() {
  const [scope, setScope] = useState('role') // 'role' | 'user'
  const [selectedRole, setSelectedRole] = useState('Technician')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [users, setUsers] = useState([])
  const [savedConfigs, setSavedConfigs] = useState([])
  const [selectedTemplate, setSelectedTemplate] = useState('technician_field')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadData = async () => {
    setLoading(true)
    try {
      const [configs, userList] = await Promise.all([
        api.settings.getHomeTemplates(),
        api.users.list(),
      ])
      setSavedConfigs(configs)
      setUsers(userList)
      if (!selectedUserId && userList.length > 0) {
        setSelectedUserId(userList[0]._id)
      }
    } catch (err) {
      setError(err.message || 'Failed to load home template settings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    setMessage('')
    setError('')
    if (scope === 'role') {
      const roleCfg = savedConfigs.find(c => c.scope === 'role' && c.target === selectedRole)
      setSelectedTemplate(roleCfg?.templateId || DEFAULT_ROLE_TEMPLATES[selectedRole] || 'admin_overview')
    } else if (selectedUserId) {
      const targetUser = users.find(u => u._id === selectedUserId)
      const baseRole = targetUser?.userType || 'ViewOnly'
      const userCfg = savedConfigs.find(c => c.scope === 'user' && c.target === selectedUserId)
      const roleCfg = savedConfigs.find(c => c.scope === 'role' && c.target === baseRole)
      setSelectedTemplate(
        userCfg?.templateId || roleCfg?.templateId || DEFAULT_ROLE_TEMPLATES[baseRole] || 'admin_overview'
      )
    }
  }, [scope, selectedRole, selectedUserId, savedConfigs, users])

  const targetId = scope === 'role' ? selectedRole : selectedUserId
  const hasCustomOverride = savedConfigs.some(c => c.scope === scope && c.target === targetId)

  const handleSave = async () => {
    if (!targetId) {
      setError('Please select a role or user.')
      return
    }
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await api.settings.saveHomeTemplate({
        scope,
        target: targetId,
        templateId: selectedTemplate,
      })
      await loadData()
      setMessage('Home screen template saved! Users will see the updated home screen on their next refresh/login.')
    } catch (err) {
      setError(err.message || 'Failed to save home template.')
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
      await api.settings.resetHomeTemplate(scope, targetId)
      await loadData()
      setMessage('Reset to default role home template.')
    } catch (err) {
      setError(err.message || 'Failed to reset template.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">Home Screen Templates</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign a different home screen template for each role or individual user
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
            {saving ? 'Saving...' : 'Save Template'}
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

      {/* Target Selector */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1.5">Configure Template By</label>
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
                {USER_TYPES.map(r => (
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
        </div>
      </div>

      {/* Template Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-400">
          Loading templates...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {HOME_TEMPLATES.map(tpl => {
            const isSelected = selectedTemplate === tpl.id
            return (
              <div
                key={tpl.id}
                onClick={() => setSelectedTemplate(tpl.id)}
                className={`bg-white rounded-xl border-2 overflow-hidden cursor-pointer transition-all hover:-translate-y-0.5 shadow-sm ${
                  isSelected ? 'border-[#0a2d5e] ring-2 ring-[#0a2d5e]/20 shadow-md' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className={`bg-gradient-to-r ${tpl.color} p-4 text-white flex items-start justify-between gap-2`}>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                      {tpl.badge}
                    </div>
                    <h3 className="text-base font-bold mt-0.5">{tpl.name}</h3>
                  </div>
                  {isSelected && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-[#0a2d5e] shrink-0">
                      Selected
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">{tpl.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tpl.highlights.map(h => (
                      <span key={h} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
