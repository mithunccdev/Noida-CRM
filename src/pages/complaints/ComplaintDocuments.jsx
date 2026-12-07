import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { compressImageFile } from '../../lib/imageCompression'
import SearchableSelect from '../../components/SearchableSelect'

const DOCUMENT_TYPES = [
  'Invoice',
  'Product Image',
  'Defective Spare Image',
  'Warranty Card Image',
]

function getExtension(doc) {
  if (doc.fileName && doc.fileName.includes('.')) {
    return doc.fileName.split('.').pop()
  }
  if (doc.mimeType?.includes('pdf')) return 'pdf'
  if (doc.mimeType?.includes('png')) return 'png'
  if (doc.mimeType?.includes('mp4')) return 'mp4'
  return 'jpg'
}

export default function ComplaintDocuments() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isAdmin = user?.userType === 'Admin'

  const [complaint, setComplaint] = useState(null)
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)

  const [documentType, setDocumentType] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [filterType, setFilterType] = useState('')
  const [previewDoc, setPreviewDoc] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = async () => {
    setLoading(true)
    try {
      const [compList, docList] = await Promise.all([
        api.complaints.list().catch(() => []),
        api.complaintDocuments.list(id).catch(() => []),
      ])
      const found = compList.find(c => c._id === id)
      setComplaint(found || null)
      setDocs(docList)
    } catch (err) {
      setError(err.message || 'Failed to load documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [id])

  const handleFileChange = (e) => {
    setSelectedFiles(Array.from(e.target.files || []))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!documentType) {
      setError('Please select a Document Type.')
      return
    }
    if (selectedFiles.length === 0) {
      setError('Please choose at least one file to upload.')
      return
    }

    setUploading(true)
    try {
      const encoded = await Promise.all(
        selectedFiles.map(f => compressImageFile(f, { maxDim: 960, maxSizeKB: 150 }))
      )
      const created = await api.complaintDocuments.upload(id, {
        documentType,
        files: encoded,
      })
      setSuccess(
        `Uploaded ${created.length} file(s): ${created.map(d => d.displayName).join(', ')}`
      )
      setSelectedFiles([])
      const inputEl = document.getElementById('doc-file-input')
      if (inputEl) inputEl.value = ''
      await loadAll()
    } catch (err) {
      setError(err.message || 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.displayName}"?`)) return
    try {
      await api.complaintDocuments.delete(id, doc._id)
      setDocs(prev => prev.filter(d => d._id !== doc._id))
    } catch (err) {
      alert(err.message || 'Failed to delete document')
    }
  }

  const filteredDocs = useMemo(() => {
    return docs.filter(d => !filterType || d.documentType === filterType)
  }, [docs, filterType])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">
            Call Management — View / Upload Documents
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Complaint No:{' '}
            <span className="font-semibold text-blue-700">
              {complaint?.complaintNo || id}
            </span>
            {complaint?.name ? ` · Customer: ${complaint.name}` : ''}
            {complaint?.registeredNumber ? ` (${complaint.registeredNumber})` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate(`/complaint/edit/${id}`)}
            style={{ background: '#0a2d5e' }}
            className="px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90"
          >
            ← Back to Complaint
          </button>
          <button
            type="button"
            onClick={() => navigate('/all-complaints')}
            className="px-4 py-2 border border-slate-300 bg-white text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
          >
            All Complaints
          </button>
        </div>
      </div>

      {/* Upload Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">
          Upload File
        </h2>

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg px-4 py-3 mb-4">
            {success}
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-end">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-600">
                Attachment <span className="italic text-slate-400">(doc, png, jpg, jpeg, pdf, mp4 — multiple allowed)</span>
              </label>
              <input
                id="doc-file-input"
                type="file"
                multiple
                accept=".doc,.docx,.png,.jpg,.jpeg,.pdf,.mp4,image/*,application/pdf"
                onChange={handleFileChange}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {selectedFiles.length > 0 && (
                <span className="text-xs text-blue-700 font-medium">
                  {selectedFiles.length} file(s) selected: {selectedFiles.map(f => f.name).join(', ')}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-600">
                Document Type <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                required
                value={documentType}
                onChange={e => setDocumentType(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select Document Type</option>
                {DOCUMENT_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </SearchableSelect>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/complaint/edit/${id}`)}
              className="px-5 py-2 border border-slate-300 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50"
            >
              CLOSE
            </button>
            <button
              type="submit"
              disabled={uploading}
              style={{ background: '#0a2d5e' }}
              className="px-6 py-2 text-white rounded-lg text-sm font-medium disabled:opacity-60"
            >
              {uploading ? 'UPLOADING...' : 'SUBMIT'}
            </button>
          </div>
        </form>
      </div>

      {/* Saved Documents View & Download Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">
            Uploaded Documents ({filteredDocs.length})
          </h2>
          <div className="w-64">
            <SearchableSelect
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              <option value="">All Document Types</option>
              {DOCUMENT_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </SearchableSelect>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-400">Loading documents...</div>
        ) : filteredDocs.length === 0 ? (
          <div className="py-10 text-center text-sm font-medium text-red-500">
            No Documents Found
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDocs.map(doc => {
              const isImage = doc.mimeType?.startsWith('image/') || doc.fileData?.startsWith('data:image/')
              const isPdf = doc.mimeType === 'application/pdf' || doc.fileData?.startsWith('data:application/pdf')
              const ext = getExtension(doc)
              const downloadFileName = `${doc.complaintNo || 'complaint'}_${doc.displayName}.${ext}`

              return (
                <div
                  key={doc._id}
                  className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40 flex flex-col"
                >
                  <div
                    onClick={() => setPreviewDoc(doc)}
                    className="h-44 bg-slate-100 flex items-center justify-center cursor-pointer overflow-hidden"
                  >
                    {isImage ? (
                      <img
                        src={doc.fileData}
                        alt={doc.displayName}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <div className="text-3xl mb-1">{isPdf ? '📄' : '📎'}</div>
                        <div className="text-xs font-semibold text-slate-700">
                          {isPdf ? 'PDF Document' : (doc.fileName || 'Attachment')}
                        </div>
                        <div className="text-[11px] text-blue-600 mt-1">Click to View</div>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 bg-white flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-800">{doc.displayName}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700">
                          {doc.documentType}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 truncate">
                        {doc.fileName} · By {doc.uploadedBy}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="text-blue-600 hover:underline font-medium"
                        >
                          View
                        </button>
                        <a
                          href={doc.fileData}
                          download={downloadFileName}
                          className="text-emerald-700 hover:underline font-medium"
                        >
                          Download
                        </a>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(doc)}
                          className="text-red-600 hover:underline font-medium"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* View Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-800">{previewDoc.displayName}</div>
                <div className="text-xs text-slate-500">
                  {previewDoc.complaintNo} · {previewDoc.fileName}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={previewDoc.fileData}
                  download={`${previewDoc.complaintNo || 'complaint'}_${previewDoc.displayName}.${getExtension(previewDoc)}`}
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700"
                >
                  Download
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="text-slate-500 hover:text-slate-800 text-lg font-bold px-2"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-slate-100">
              {previewDoc.mimeType?.startsWith('image/') || previewDoc.fileData?.startsWith('data:image/') ? (
                <img src={previewDoc.fileData} alt={previewDoc.displayName} className="max-w-full max-h-[75vh] rounded" />
              ) : previewDoc.mimeType === 'application/pdf' || previewDoc.fileData?.startsWith('data:application/pdf') ? (
                <iframe src={previewDoc.fileData} title={previewDoc.displayName} className="w-full h-[75vh] rounded border-0" />
              ) : (
                <div className="text-center p-8">
                  <p className="text-sm text-slate-600 mb-3">Preview not available for this file type.</p>
                  <a
                    href={previewDoc.fileData}
                    download={`${previewDoc.complaintNo || 'complaint'}_${previewDoc.displayName}.${getExtension(previewDoc)}`}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"
                  >
                    Download File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
