import { useState } from 'react'
import PageTable from './PageTable'

export default function ReportPage({ title, columns = [], data = [], extraFilters }) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">{title}</h1>
      <div className="bg-white rounded shadow p-5 mb-4">
        <h2 className="text-base font-semibold text-gray-700 mb-4">Search {title}</h2>
        <div className="flex flex-wrap items-end gap-5">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Date From</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500">Date To</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
          </div>
          {extraFilters}
          <div className="flex gap-2">
            <button className="px-8 py-2 text-white font-medium rounded text-sm"
              style={{ background: '#0a2d5e' }}>
              Search
            </button>
            <button className="flex items-center gap-1.5 px-4 py-2 text-white font-medium rounded text-sm bg-green-600 hover:bg-green-700">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
              Export Excel
            </button>
          </div>
        </div>
      </div>
      <PageTable title={title} columns={columns} data={data} />
    </div>
  )
}
