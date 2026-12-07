import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { compressImageFile } from '../../lib/imageCompression'

export default function AllQuotationProducts() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [togglingId, setTogglingId] = useState(null)

  // Modal state for editing photos & quotation price
  const [editingProduct, setEditingProduct] = useState(null)
  const [editPrice, setEditPrice] = useState('')
  const [editPhotos, setEditPhotos] = useState([])
  const [editActive, setEditActive] = useState(false)
  const [savingModal, setSavingModal] = useState(false)
  const [previewPhoto, setPreviewPhoto] = useState(null)

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const data = await api.products.list()
      setProducts(data)
    } catch (err) {
      console.error(err)
      setProducts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const categories = useMemo(() => {
    return [...new Set(products.map(p => p.category).filter(Boolean))].sort()
  }, [products])

  const filtered = useMemo(() => {
    return products.filter(p => {
      if (statusFilter === 'active' && !p.quotationActive) return false
      if (statusFilter === 'inactive' && p.quotationActive) return false
      if (categoryFilter && p.category !== categoryFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const hay = `${p.productName} ${p.modelNo} ${p.category} ${p.productGroup} ${p.hsn}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [products, statusFilter, categoryFilter, search])

  const toggleQuotationActive = async (product) => {
    setTogglingId(product._id)
    const nextVal = !product.quotationActive
    try {
      const updated = await api.products.update(product._id, { quotationActive: nextVal })
      setProducts(prev => prev.map(p => (p._id === product._id ? updated : p)))
    } catch (err) {
      alert(err.message || 'Failed to update quotation status')
    } finally {
      setTogglingId(null)
    }
  }

  const openModal = (product) => {
    setEditingProduct(product)
    setEditPrice(product.quotationPrice ?? '')
    setEditPhotos(Array.isArray(product.photos) ? [...product.photos] : [])
    setEditActive(!!product.quotationActive)
  }

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    try {
      const compressed = await Promise.all(
        files.map(f => compressImageFile(f, { maxDim: 720, maxSizeKB: 100 }))
      )
      setEditPhotos(prev => [...prev, ...compressed.map(c => c.fileData)])
    } catch {
      alert('Failed to process one or more selected images.')
    }
    e.target.value = ''
  }

  const removePhoto = (idx) => {
    setEditPhotos(prev => prev.filter((_, i) => i !== idx))
  }

  const handleSaveModal = async (e) => {
    e.preventDefault()
    if (!editingProduct) return
    setSavingModal(true)
    try {
      const updated = await api.products.update(editingProduct._id, {
        quotationPrice: editPrice === '' ? 0 : Number(editPrice),
        photos: editPhotos,
        quotationActive: editActive,
      })
      setProducts(prev => prev.map(p => (p._id === editingProduct._id ? updated : p)))
      setEditingProduct(null)
    } catch (err) {
      alert(err.message || 'Failed to save product quotation settings.')
    } finally {
      setSavingModal(false)
    }
  }

  const activeCount = products.filter(p => p.quotationActive).length
  const withPhotosCount = products.filter(p => Array.isArray(p.photos) && p.photos.length > 0).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-slate-800 font-semibold">All Quotation Products</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Synced with Products catalog — activate products for quotation and upload photos
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/new-quotation')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg"
          >
            + New Quotation
          </button>
          <button
            onClick={() => navigate('/add-product')}
            style={{ background: '#0a2d5e' }}
            className="px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90"
          >
            + Add Product
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Catalog Products</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{products.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Active for Quotation</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{activeCount}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Products With Photos</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{withPhotosCount}</div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <span className="font-semibold text-slate-800">
            Products ({filtered.length})
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <SearchableSelect
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              <option value="">All Quotation Status</option>
              <option value="active">Active for Quotation</option>
              <option value="inactive">Not Activated</option>
            </SearchableSelect>
            <SearchableSelect
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              <option value="">All Categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </SearchableSelect>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, model, HSN..."
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2.5 px-3 text-xs">#</th>
                <th className="text-left py-2.5 px-3 text-xs">Photos</th>
                <th className="text-left py-2.5 px-3 text-xs">Product Name</th>
                <th className="text-left py-2.5 px-3 text-xs">Model No</th>
                <th className="text-left py-2.5 px-3 text-xs">Category / Group</th>
                <th className="text-right py-2.5 px-3 text-xs">Quotation Price</th>
                <th className="text-center py-2.5 px-3 text-xs">Quotation Status</th>
                <th className="text-center py-2.5 px-3 text-xs">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-8 text-slate-400">Loading products...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    No products found. Create products in the Products section first.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => {
                  const photos = Array.isArray(row.photos) ? row.photos : []
                  return (
                    <tr key={row._id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        {photos.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <img
                              src={photos[0]}
                              alt={row.productName}
                              onClick={() => setPreviewPhoto(photos[0])}
                              className="w-10 h-10 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80"
                            />
                            {photos.length > 1 && (
                              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                +{photos.length - 1}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No photo</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">{row.productName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{row.modelNo || '—'}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        <div>{row.category || '—'}</div>
                        {row.productGroup && <div className="text-xs text-slate-400">{row.productGroup}</div>}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-700">
                        {row.quotationPrice ? `₹${Number(row.quotationPrice).toFixed(2)}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          disabled={togglingId === row._id}
                          onClick={() => toggleQuotationActive(row)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                            row.quotationActive
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {row.quotationActive ? 'Active for Quotation' : 'Inactive'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => openModal(row)}
                          className="px-3 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                        >
                          Photos &amp; Price
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Photos & Quotation Price Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-xl w-full p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800">{editingProduct.productName}</h3>
                <p className="text-xs text-slate-500">
                  Model: {editingProduct.modelNo || '—'} · Category: {editingProduct.category || '—'}
                </p>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div className="grid grid-cols-2 gap-4 items-center">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600">Quotation Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editPrice}
                    onChange={e => setEditPrice(e.target.value)}
                    placeholder="0.00"
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    id="quotation-active-checkbox"
                    type="checkbox"
                    checked={editActive}
                    onChange={e => setEditActive(e.target.checked)}
                    className="w-4 h-4 accent-[#0a2d5e]"
                  />
                  <label htmlFor="quotation-active-checkbox" className="text-sm font-medium text-slate-700 cursor-pointer">
                    Active for Quotation
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">
                  Product Photos (saved in database)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />

                {editPhotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-3 mt-3">
                    {editPhotos.map((src, idx) => (
                      <div key={idx} className="relative group border border-slate-200 rounded-lg overflow-hidden">
                        <img src={src} alt={`Photo ${idx + 1}`} className="w-full h-20 object-cover" />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white text-xs flex items-center justify-center opacity-90 hover:opacity-100"
                          title="Remove photo"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingModal}
                  style={{ background: '#0a2d5e' }}
                  className="px-5 py-2 text-white rounded-lg text-sm font-medium disabled:opacity-60"
                >
                  {savingModal ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Preview Lightbox */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <img
            src={previewPhoto}
            alt="Product preview"
            className="max-w-full max-h-[85vh] rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  )
}
