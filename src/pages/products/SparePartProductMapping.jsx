import SearchableSelect from '../../components/SearchableSelect'
import BulkUploadUI from '../../components/BulkUploadUI'
import { useState, useEffect, useMemo } from 'react'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'
import { useAuth } from '../../context/AuthContext'

export default function SparePartProductMapping() {
  const { user } = useAuth()
  const { categories, allProducts, allSpareParts, getGroups } = useProductData()
  const [mappings, setMappings] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')

  const [selectedSpareKey, setSelectedSpareKey] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterGroup, setFilterGroup] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [selectedProductIds, setSelectedProductIds] = useState([])

  const loadMappings = async () => {
    setLoading(true)
    try {
      const list = await api.sparePartProductMappings.list()
      setMappings(list)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMappings()
  }, [])

  const selectedSpare = useMemo(() => {
    if (!selectedSpareKey) return null
    return allSpareParts.find(
      s => s._id === selectedSpareKey || s.sparePartCode === selectedSpareKey
    ) || null
  }, [selectedSpareKey, allSpareParts])

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    return allProducts.filter(p => {
      if (filterCategory && p.category !== filterCategory) return false
      if (filterGroup && p.productGroup !== filterGroup) return false
      if (!q) return true
      return (
        (p.modelNo || '').toLowerCase().includes(q) ||
        (p.productName || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.productGroup || '').toLowerCase().includes(q)
      )
    })
  }, [allProducts, filterCategory, filterGroup, productSearch])

  const toggleProduct = (prodId) => {
    setSelectedProductIds(prev =>
      prev.includes(prodId) ? prev.filter(id => id !== prodId) : [...prev, prodId]
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!selectedSpare) {
      alert('Please select a Spare Part.')
      return
    }
    if (selectedProductIds.length === 0) {
      alert('Please select at least one Product to map.')
      return
    }

    setSaving(true)
    setMessage('')
    try {
      const rows = selectedProductIds.map(pid => {
        const prod = allProducts.find(p => p._id === pid)
        return {
          sparePartCode: selectedSpare.sparePartCode || '',
          sparePartName: selectedSpare.sparePartName || '',
          productModelNo: prod?.modelNo || '',
          productName: prod?.productName || '',
          category: prod?.category || selectedSpare.category || '',
          productGroup: prod?.productGroup || selectedSpare.productGroup || '',
        }
      })
      const res = await api.sparePartProductMappings.bulk(rows)
      setMessage(`Saved ${res?.count ?? rows.length} spare part to product mapping(s).`)
      setSelectedProductIds([])
      await loadMappings()
    } catch (err) {
      alert(err.message || 'Failed to save mappings')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this spare part to product mapping?')) return
    try {
      await api.sparePartProductMappings.delete(id)
      await loadMappings()
    } catch (err) {
      alert(err.message || 'Failed to delete mapping')
    }
  }

  const filteredMappings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return mappings.filter(m =>
      !q ||
      (m.sparePartCode || '').toLowerCase().includes(q) ||
      (m.sparePartName || '').toLowerCase().includes(q) ||
      (m.productModelNo || '').toLowerCase().includes(q) ||
      (m.productName || '').toLowerCase().includes(q) ||
      (m.category || '').toLowerCase().includes(q) ||
      (m.productGroup || '').toLowerCase().includes(q)
    )
  }, [mappings, search])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg text-blue-800 font-semibold">Spare Part to Product Mapping</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Map spare parts to compatible products individually or in bulk via CSV template
        </p>
      </div>

      <div className="bg-white rounded shadow p-6">
        <BulkUploadUI
          type="sparePartProductMappings"
          fields={['sparePartCode', 'sparePartName', 'productModelNo', 'productName', 'category', 'productGroup']}
          templateNote="Fill sparePartCode & productModelNo (names/categories auto-resolve if blank)"
          onComplete={loadMappings}
        />

        {message && (
          <div className="mb-4 px-4 py-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {message}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600 font-medium">
                Spare Part SKU / Code <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                required
                value={selectedSpareKey}
                onChange={e => setSelectedSpareKey(e.target.value)}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white"
              >
                <option value="">Select Spare Part SKU / Code</option>
                {allSpareParts.map(sp => (
                  <option key={sp._id} value={sp._id}>
                    {sp.sparePartCode || sp.sparePartName} — {sp.sparePartName}
                  </option>
                ))}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600 font-medium">Spare Part Name</label>
              <input
                type="text"
                readOnly
                value={selectedSpare?.sparePartName || ''}
                placeholder="Auto-filled from Spare Part SKU"
                className="border border-gray-200 rounded px-2 py-2 text-sm bg-gray-100 text-gray-700 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">Filter by Category</label>
              <SearchableSelect
                value={filterCategory}
                onChange={e => { setFilterCategory(e.target.value); setFilterGroup('') }}
                className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white"
              >
                <option value="">All Categories</option>
                {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">Filter by Product Group</label>
              <SearchableSelect
                value={filterGroup}
                onChange={e => setFilterGroup(e.target.value)}
                disabled={!filterCategory}
                className={`border border-gray-300 rounded px-2 py-1.5 text-sm bg-white ${!filterCategory ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <option value="">All Groups</option>
                {getGroups(filterCategory).map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">Search Products</label>
              <input
                type="text"
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                placeholder="Filter by Model No / Product Name..."
                className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm text-gray-600 font-medium">
                Select Products ({selectedProductIds.length} selected)
              </label>
              {filteredProducts.length > 0 && (
                <div className="flex gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedProductIds(filteredProducts.map(p => p._id))}
                    className="text-blue-600 hover:underline"
                  >
                    Select All Visible
                  </button>
                  {selectedProductIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedProductIds([])}
                      className="text-gray-500 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-3 border border-gray-200 rounded bg-gray-50/50">
              {filteredProducts.length === 0 ? (
                <div className="text-xs text-gray-400 col-span-full">No matching products found.</div>
              ) : (
                filteredProducts.map(p => (
                  <label
                    key={p._id}
                    className={`flex items-center gap-2 p-2 rounded border cursor-pointer text-xs ${
                      selectedProductIds.includes(p._id)
                        ? 'bg-blue-50 border-blue-300'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedProductIds.includes(p._id)}
                      onChange={() => toggleProduct(p._id)}
                      className="w-4 h-4 accent-[#0a2d5e]"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-800 truncate">{p.modelNo || p.productName}</div>
                      <div className="text-gray-500 truncate">{p.productName}</div>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{ background: '#0a2d5e' }}
            className="px-6 py-2 text-white text-sm font-medium rounded disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Mapping'}
          </button>
        </form>
      </div>

      {/* Existing Mappings Table */}
      <div className="bg-white rounded shadow">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <span className="font-semibold text-gray-700 text-sm">
            Mapped Spare Parts &amp; Products : {filteredMappings.length}
          </span>
          <input
            type="text"
            placeholder="Search mappings..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1 text-sm w-56"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-xs font-semibold text-gray-600">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Spare Part SKU / Code</th>
                <th className="py-2.5 px-3">Spare Part Name</th>
                <th className="py-2.5 px-3">Product Model No / SKU</th>
                <th className="py-2.5 px-3">Product Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Product Group</th>
                {user?.userType === 'Admin' && <th className="py-2.5 px-3 text-center">Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-6 text-gray-400">Loading mappings...</td></tr>
              ) : filteredMappings.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-6 text-gray-400">No mappings found</td></tr>
              ) : (
                filteredMappings.map((m, idx) => (
                  <tr key={m._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-3 text-gray-500">{idx + 1}</td>
                    <td className="py-2 px-3 font-medium text-blue-700 whitespace-nowrap">{m.sparePartCode || '-'}</td>
                    <td className="py-2 px-3 text-gray-800">{m.sparePartName || '-'}</td>
                    <td className="py-2 px-3 font-medium text-gray-800 whitespace-nowrap">{m.productModelNo || '-'}</td>
                    <td className="py-2 px-3 text-gray-700">{m.productName || '-'}</td>
                    <td className="py-2 px-3 text-gray-600">{m.category || '-'}</td>
                    <td className="py-2 px-3 text-gray-600">{m.productGroup || '-'}</td>
                    {user?.userType === 'Admin' && (
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleDelete(m._id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
