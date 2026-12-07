import SearchableSelect from '../components/SearchableSelect'
import { useState } from 'react'
import PageTable from '../components/PageTable'

const columns = [
  { key: 'state', label: 'State' },
  { key: 'zone', label: 'Zone' },
  { key: 'manager', label: 'State Manager' },
]

export default function StateMapping() {
  const [state, setState] = useState('')
  const [zone, setZone] = useState('')
  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">State Mapping</h1>
      <div className="bg-white rounded shadow p-6 mb-4">
        <h2 className="text-base font-semibold text-gray-700 mb-4">Search State Mapping</h2>
        <div className="grid grid-cols-3 gap-6">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">State</label>
            <SearchableSelect value={state} onChange={e => setState(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {['Delhi','Maharashtra','Karnataka','Gujarat','Rajasthan','Uttar Pradesh'].map(s => <option key={s}>{s}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Zone</label>
            <SearchableSelect value={zone} onChange={e => setZone(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
              <option value="">Select</option>
              {['North','South','East','West','Central'].map(z => <option key={z}>{z}</option>)}
            </SearchableSelect>
          </div>
          <div className="flex items-end">
            <button className="px-8 py-2 text-white font-medium rounded text-sm" style={{ background: '#0a2d5e' }}>Search</button>
          </div>
        </div>
      </div>
      <PageTable title="State Mapping" columns={columns} data={[]} />
    </div>
  )
}
