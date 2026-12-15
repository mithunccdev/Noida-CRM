import { useState } from 'react'
import { api } from '../lib/api'

const YES_NO_FIELDS = new Set(['serialised', 'returnable', 'repairable'])

const normalizeYesNo = (val) => {
  const v = String(val || '').trim().toLowerCase()
  if (v === 'y' || v === 'yes' || v === 'true' || v === '1') return 'Yes'
  if (v === 'n' || v === 'no' || v === 'false' || v === '0') return 'No'
  return val
}

export default function BulkUploadUI({ type, fields, templateName, templateNote, onComplete }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const downloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8," + fields.join(",")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `${templateName || type}_template.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setError('')
    setLoading(true)

    const reader = new FileReader()
    reader.onload = async (event) => {
      try {
        const text = event.target.result
        const rows = text
          .split(/\r?\n/)
          .map(row => row.split(',').map(cell => cell.replace(/^"|"$/g, '').trim()))
          .filter(r => r.some(Boolean))
        if (rows.length < 2) throw new Error('CSV must contain a header row and at least one data row')
        const headers = rows[0]
        const data = rows.slice(1).map(row => {
          const obj = {}
          headers.forEach((h, i) => {
            if (h && row[i] !== undefined && row[i] !== '') {
              obj[h] = YES_NO_FIELDS.has(h) ? normalizeYesNo(row[i]) : row[i]
            }
          })
          return obj
        }).filter(obj => Object.keys(obj).length > 0)

        if (data.length === 0) throw new Error('No valid data found in CSV')
        
        const res = await api[type].bulk(data)
        const added = res?.count ?? data.length
        const updated = res?.updated ?? 0
        alert(
          updated > 0
            ? `Bulk upload complete: ${added} added, ${updated} updated!`
            : `Successfully uploaded ${added} records!`
        )
        if (onComplete) onComplete()
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
        e.target.value = null
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-4 flex flex-col gap-4 mb-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-blue-900">Bulk Upload</h3>
          <p className="text-xs text-blue-700/70">
            Upload multiple records via CSV file{templateNote ? ` · ${templateNote}` : ''}
          </p>
        </div>
        <button onClick={downloadTemplate}
          className="text-xs font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1 py-1 px-2 rounded hover:bg-blue-100 transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download Template
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <label className={`relative flex items-center justify-center gap-2 border-2 border-dashed rounded-lg p-4 transition-all cursor-pointer ${loading ? 'opacity-50 pointer-events-none' : 'hover:border-blue-400 hover:bg-blue-50 border-blue-200 bg-white'}`}>
          <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" disabled={loading} />
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-blue-600 font-medium">
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
              Uploading...
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-500">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              <span>Click to upload CSV</span>
            </div>
          )}
        </label>
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    </div>
  )
}
