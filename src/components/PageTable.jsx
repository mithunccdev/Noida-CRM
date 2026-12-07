import SearchableSelect from './SearchableSelect'
import { useState } from 'react'

export default function PageTable({ title, columns, data, actions, showExport = true }) {
  const [search, setSearch] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [page, setPage] = useState(1)

  const filtered = data.filter(row =>
    Object.values(row).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  )
  const totalPages = Math.ceil(filtered.length / rowsPerPage)
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage)

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800">{title}</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
            {filtered.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {showExport && (
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-lg bg-emerald-600 hover:bg-emerald-700 shadow-xs">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
              Export XLS
            </button>
          )}
          {actions && <div className="flex gap-2">{actions}</div>}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          Show
          <SearchableSelect
            value={rowsPerPage}
            onChange={e => { setRowsPerPage(Number(e.target.value)); setPage(1) }}
            className="border border-slate-300 rounded-lg px-2.5 py-1 text-sm bg-white"
          >
            {[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}
          </SearchableSelect>
          Rows
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">Search:</label>
          <input
            type="text"
            value={search}
            placeholder="Filter records..."
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-56 bg-slate-50/50"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 px-3 text-gray-600 font-semibold">#</th>
              {columns.map(col => (
                <th key={col.key} className="text-left py-2 px-3 text-gray-600 font-semibold whitespace-nowrap">
                  {col.label}
                  <button className="ml-1 text-gray-400">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 5.83L15.17 9l1.41-1.41L12 3 7.41 7.59 8.83 9 12 5.83zm0 12.34L8.83 15l-1.41 1.41L12 21l4.59-4.59L15.17 15 12 18.17z"/>
                    </svg>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="text-center py-8 text-gray-400">
                  No data available
                </td>
              </tr>
            ) : (
              paginated.map((row, i) => (
                <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-500">{(page - 1) * rowsPerPage + i + 1}</td>
                  {columns.map(col => (
                    <td key={col.key} className="py-2 px-3 text-gray-700">
                      {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
        <div>
          Showing {filtered.length === 0 ? 0 : (page - 1) * rowsPerPage + 1} to{' '}
          {Math.min(page * rowsPerPage, filtered.length)} of {filtered.length} entries
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-100"
          >
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`px-3 py-1 border rounded-lg ${page === p ? 'bg-[#0a2d5e] text-white border-[#0a2d5e]' : 'border-slate-300 hover:bg-slate-100'}`}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="px-3 py-1 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-100"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
