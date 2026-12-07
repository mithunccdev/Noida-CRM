import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { USER_TYPES } from '../../lib/permissions'
import BulkUploadUI from '../../components/BulkUploadUI'

const STATES = ['Andhra Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himanchal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh East 1',
  'Uttarakhand','West Bengal','Uttar Pradesh West','Uttar Pradesh East 2']

const PRICE_TYPES = [
  'MRP (North, Central, East & Karnataka)',
  'MRP (West & South Except Karnataka)',
  'MRP (Kerala)',
]

const EMPTY = {
  userType: '', name: '', username: '', email: '',
  password: '', confirmPassword: '', designation: '', contactNo: '',
  pincode: '', city: '', district: '', state: '', landmark: '', address: '', priceType: '', employeeId: '',
  status: 'Active',
}

export default function AddUser() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const isEdit = !!editId
  const { user: currentUser } = useAuth()

  const [form, setForm] = useState({ ...EMPTY, allocatedStates: [], allocatedZones: [] })
  const [zones, setZones] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(false)
  const [createdUser, setCreatedUser] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [stateSearch, setStateSearch] = useState('')
  const [showStateDropdown, setShowStateDropdown] = useState(false)
  const [zoneSearch, setZoneSearch] = useState('')
  const [showZoneDropdown, setShowZoneDropdown] = useState(false)

  useEffect(() => {
    api.zones.list().then(setZones).catch(() => {})
  }, [])

  const toggleZone = (zName) => {
    const current = form.allocatedZones || []
    if (current.includes(zName)) {
      set('allocatedZones', current.filter(x => x !== zName))
    } else {
      set('allocatedZones', [...current, zName])
    }
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const toggleState = (s) => {
    const current = form.allocatedStates || []
    if (current.includes(s)) {
      set('allocatedStates', current.filter(x => x !== s))
    } else {
      set('allocatedStates', [...current, s])
    }
  }

  const selectAllStates = () => {
    if ((form.allocatedStates || []).length === STATES.length) {
      set('allocatedStates', [])
    } else {
      set('allocatedStates', [...STATES])
    }
  }

  // Load user data if editing
  useEffect(() => {
    if (!editId) return
    setFetchLoading(true)
    api.users.list()
      .then(users => {
        const found = users.find(u => u._id === editId)
        if (found) {
          setForm({
            userType:    found.userType || '',
            name:        found.name || '',
            username:    found.username || '',
            email:       found.email || '',
            password:    '',
            confirmPassword: '',
            designation: found.designation || '',
            contactNo:   found.contactNo || '',
            pincode:     found.pincode || '',
            city:        found.city || '',
            district:    found.district || '',
            state:       found.state || '',
            landmark:    found.landmark || '',
            address:     found.address || '',
            priceType:   found.priceType || '',
            allocatedStates: found.allocatedStates || [],
            allocatedZones:  found.allocatedZones || [],
            employeeId:  found.employeeId || '',
            status:      found.status || 'Active',
          })
        }
      })
      .catch(e => setError(e.message))
      .finally(() => setFetchLoading(false))
  }, [editId])

  const [landmarkOptions, setLandmarkOptions] = useState([])

  useEffect(() => {
    if (form.pincode && form.pincode.length === 6) {
      api.pincode.getDetails(form.pincode).then(res => {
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
  }, [form.pincode])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setCreatedUser(null)
    setSuccess('')

    // Password validations
    if (!isEdit || form.password) {
      if (!isEdit && !form.password) {
        setError('Password is required when creating a user.')
        return
      }
      if (form.password && form.password !== form.confirmPassword) {
        setError('Passwords do not match')
        return
      }
      if (form.password && form.password.length < 8) {
        setError('Password must be at least 8 characters')
        return
      }
    }
    if (!form.userType) {
      setError('Please select a User Type')
      return
    }

    setLoading(true)
    try {
      const payload = {
        username:    form.username,
        name:        form.name.trim(),
        email:       form.email || undefined,
        userType:    form.userType,
        designation: form.designation,
        contactNo:   form.contactNo,
        pincode:     form.pincode,
        city:        form.city,
        district:    form.district,
        state:       form.state,
        landmark:    form.landmark,
        address:     form.address,
        allocatedStates: form.allocatedStates,
        allocatedZones: form.allocatedZones || [],
        employeeId:  form.employeeId,
        status:      form.status || 'Active',
      }

      // Only include password if provided
      if (form.password) payload.password = form.password

      if (isEdit) {
        await api.users.update(editId, payload)
        setSuccess('User updated successfully!')
      } else {
        const record = await api.users.create({ ...payload, status: 'Active' })
        setCreatedUser({ username: record.username, userType: record.userType, name: record.name })
        setForm({ ...EMPTY, allocatedStates: [], allocatedZones: [] })
      }
    } catch (err) {
      setError(err?.message || 'Operation failed. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  if (fetchLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400 text-sm">
        Loading user data...
      </div>
    )
  }

  return (
    <div onClick={() => { setShowStateDropdown(false); setShowZoneDropdown(false) }}>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">User</h1>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6">
          {isEdit ? 'Edit User' : 'Add User'}
        </h2>

        {!isEdit && (
          <BulkUploadUI
            type="users"
            fields={[
              'userType', 'name', 'username', 'password', 'email',
              'employeeId', 'designation', 'contactNo', 'address',
              'pincode', 'city', 'district', 'state', 'landmark',
              'allocatedStates', 'status',
            ]}
            onComplete={() => navigate('/users-list')}
          />
        )}

        {/* Success: created */}
        {createdUser && (
          <div className="bg-green-50 border border-green-300 rounded p-4 mb-5 flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 text-green-700 font-semibold text-sm mb-1">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
                User created successfully!
              </div>
              <div className="text-sm text-green-600 space-y-0.5">
                <div><span className="font-medium">Username:</span> {createdUser.username}</div>
                <div><span className="font-medium">Name:</span> {createdUser.name}</div>
                <div><span className="font-medium">Role:</span> {createdUser.userType}</div>
                <div className="text-green-500 text-xs mt-1">✓ This user can now log in with their username &amp; password</div>
              </div>
            </div>
            <div className="flex flex-col gap-2 shrink-0 ml-4">
              <button onClick={() => navigate('/users-list')}
                className="px-4 py-1.5 text-white text-xs rounded font-medium"
                style={{ background: '#0a2d5e' }}>
                View Users List
              </button>
              <button onClick={() => setCreatedUser(null)}
                className="px-4 py-1.5 text-gray-600 text-xs rounded font-medium border border-gray-300 hover:bg-gray-50">
                Add Another
              </button>
            </div>
          </div>
        )}

        {/* Success: updated */}
        {success && (
          <div className="bg-green-50 border border-green-300 rounded p-4 mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-700 font-semibold text-sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
              {success}
            </div>
            <button onClick={() => navigate('/users-list')}
              className="px-4 py-1.5 text-white text-xs rounded font-medium"
              style={{ background: '#0a2d5e' }}>
              Back to Users List
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 text-sm rounded px-4 py-3 mb-5 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Row 1 */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">User Type <span className="text-red-500">*</span></label>
              <SearchableSelect value={form.userType} onChange={e => set('userType', e.target.value)} required
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select</option>
                {USER_TYPES.map(t => <option key={t}>{t}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Name <span className="text-red-500">*</span></label>
              <input value={form.name} onChange={e => set('name', e.target.value)} required
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white"
                placeholder="Full Name" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Username <span className="text-red-500">*</span></label>
              <input value={form.username} onChange={e => set('username', e.target.value)} required
                readOnly={isEdit}
                className={`border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 ${isEdit ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-white'}`} />
              {isEdit && <span className="text-xs text-gray-400">Username cannot be changed</span>}
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          {/* Row 2 - Password & Employee ID */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">
                Password {!isEdit && <span className="text-red-500">*</span>}
                {isEdit && <span className="text-gray-400 text-xs ml-1">(leave blank to keep current)</span>}
              </label>
              <input type="password" value={form.password} onChange={e => set('password', e.target.value)}
                required={!isEdit}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white"
                placeholder={isEdit ? "New password (optional)" : "Min. 8 characters"} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">
                Confirm Password {!isEdit && <span className="text-red-500">*</span>}
              </label>
              <input type="password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)}
                required={!isEdit || !!form.password}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white"
                placeholder={isEdit ? "Confirm new password" : ""} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Employee Id</label>
              <input value={form.employeeId} onChange={e => set('employeeId', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Designation</label>
              <input value={form.designation} onChange={e => set('designation', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          {/* Row 3 - Contact & Address */}
          <div className="grid grid-cols-4 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Contact No</label>
              <input value={form.contactNo} onChange={e => set('contactNo', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Address</label>
              <input value={form.address} onChange={e => set('address', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Pincode</label>
              <input value={form.pincode} onChange={e => set('pincode', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">City</label>
              <input value={form.city} onChange={e => set('city', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          {/* Row 4 - Location & Allocation */}
          <div className="grid grid-cols-4 gap-6 mb-6">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">District</label>
              <input value={form.district} onChange={e => set('district', e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">State</label>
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
            
            {/* Allocated State Searchable Multi-select */}
            <div className="flex flex-col gap-1 relative">
              <label className="text-sm text-gray-500">Allocated State</label>
              <div 
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white cursor-pointer min-h-[38px] flex flex-wrap gap-1"
                onClick={(e) => { e.stopPropagation(); setShowStateDropdown(!showStateDropdown) }}
              >
                {(form.allocatedStates || []).length === 0 ? (
                  <span className="text-gray-400">Select States</span>
                ) : (form.allocatedStates || []).length === STATES.length ? (
                  <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-medium">All States selected</span>
                ) : (
                  (form.allocatedStates || []).map(s => (
                    <span key={s} className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1">
                      {s}
                      <button type="button" onClick={(e) => { e.stopPropagation(); toggleState(s) }} className="hover:text-blue-900 font-bold">×</button>
                    </span>
                  ))
                )}
              </div>
              
              {showStateDropdown && (
                <div 
                  className="absolute bottom-full left-0 right-0 z-50 mb-1 bg-white border border-gray-200 rounded shadow-lg p-2 max-h-64 overflow-y-auto"
                  onClick={e => e.stopPropagation()}
                >
                  <input 
                    type="text" 
                    autoFocus
                    value={stateSearch} 
                    onChange={e => setStateSearch(e.target.value)}
                    placeholder="Search state..."
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm mb-2 focus:outline-none focus:border-blue-600"
                  />
                  <div className="flex flex-col gap-0.5">
                    <label className="flex items-center gap-2 px-2 py-1.5 hover:bg-blue-50 rounded cursor-pointer text-sm font-semibold border-b border-gray-100 mb-1">
                      <input 
                        type="checkbox" 
                        checked={(form.allocatedStates || []).length === STATES.length}
                        onChange={selectAllStates}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                      />
                      Select All
                    </label>
                    {STATES.filter(s => s.toLowerCase().includes(stateSearch.toLowerCase())).map(s => (
                      <label key={s} className="flex items-center gap-2 px-2 py-1 hover:bg-blue-50 rounded cursor-pointer text-sm">
                        <input 
                          type="checkbox" 
                          checked={(form.allocatedStates || []).includes(s)}
                          onChange={() => toggleState(s)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                        />
                        {s}
                      </label>
                    ))}
                    {STATES.filter(s => s.toLowerCase().includes(stateSearch.toLowerCase())).length === 0 && (
                      <div className="text-gray-400 text-xs text-center py-2">No states found</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Row 5 - Allocated Zones (for Zonal Manager) & Status */}
          <div className="grid grid-cols-4 gap-6 mb-6">
            {form.userType === 'Zonal Manager' && (
              <div className="flex flex-col gap-1 relative col-span-2">
                <label className="text-sm text-gray-500 font-medium">
                  Allocated Zones (Multiple) <span className="text-blue-600 text-xs">(Zonal Manager Scope)</span>
                </label>
                <div
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white cursor-pointer min-h-[38px] flex flex-wrap gap-1"
                  onClick={(e) => { e.stopPropagation(); setShowZoneDropdown(!showZoneDropdown) }}
                >
                  {(form.allocatedZones || []).length === 0 ? (
                    <span className="text-gray-400">Select Zones</span>
                  ) : (
                    (form.allocatedZones || []).map(z => (
                      <span key={z} className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1">
                        {z}
                        <button type="button" onClick={(e) => { e.stopPropagation(); toggleZone(z) }} className="hover:text-purple-900 font-bold">×</button>
                      </span>
                    ))
                  )}
                </div>

                {showZoneDropdown && (
                  <div
                    className="absolute bottom-full left-0 right-0 z-50 mb-1 bg-white border border-gray-200 rounded shadow-lg p-2 max-h-60 overflow-y-auto"
                    onClick={e => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      autoFocus
                      value={zoneSearch}
                      onChange={e => setZoneSearch(e.target.value)}
                      placeholder="Search zone..."
                      className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm mb-2 focus:outline-none focus:border-blue-600"
                    />
                    <div className="flex flex-col gap-0.5">
                      {zones.filter(z => (z.name || '').toLowerCase().includes(zoneSearch.toLowerCase())).map(z => (
                        <label key={z._id} className="flex items-center gap-2 px-2 py-1 hover:bg-purple-50 rounded cursor-pointer text-sm">
                          <input
                            type="checkbox"
                            checked={(form.allocatedZones || []).includes(z.name)}
                            onChange={() => toggleZone(z.name)}
                            className="rounded border-gray-300 text-purple-600 w-4 h-4"
                          />
                          {z.name} {z.code ? `(${z.code})` : ''}
                        </label>
                      ))}
                      {zones.length === 0 && (
                        <div className="text-gray-400 text-xs text-center py-2">
                          No zones created yet. Create zones in Assign State page.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {isEdit && (
              <div className="flex flex-col gap-1">
                <label className="text-sm text-gray-500">Status</label>
                <SearchableSelect value={form.status} onChange={e => set('status', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                  <option>Active</option>
                  <option>In Active</option>
                </SearchableSelect>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={loading}
              style={{ background: '#0a2d5e' }}
              className="px-8 py-2 text-white font-medium rounded text-sm disabled:opacity-60 flex items-center gap-2">
              {loading && (
                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
              )}
              {loading ? (isEdit ? 'Updating...' : 'Creating...') : (isEdit ? 'UPDATE USER' : 'SUBMIT')}
            </button>
            {isEdit && (
              <button type="button" onClick={() => navigate('/users-list')}
                className="px-6 py-2 text-gray-600 font-medium rounded text-sm border border-gray-300 hover:bg-gray-50">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* SMS Gateway section */}
      {!isEdit && (
        <div className="bg-white rounded shadow p-6 mt-4">
          <h2 className="text-base font-semibold text-gray-700 mb-4">SMS Gateway</h2>
          <h3 className="text-sm font-medium text-gray-600 mb-4">Set SMS Gateway</h3>
          <div className="grid grid-cols-4 gap-6 items-end">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">SMS Gateway Type <span className="text-red-500">*</span></label>
              <div className="flex gap-4 mt-1">
                {['Smsidea','Foxxsms'].map(opt => (
                  <label key={opt} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="radio" name="smsGateway" value={opt} className="accent-blue-600" />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <button style={{ background: '#0a2d5e' }}
                className="px-8 py-2 text-white font-medium rounded text-sm">
                SUBMIT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
