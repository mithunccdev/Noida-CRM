import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import BulkUploadUI from '../../components/BulkUploadUI'

import { useProductData } from '../../hooks/useProductData'

export default function AddSparePart() {
  const navigate = useNavigate()
  const { categories, getGroups, getProducts, loadingProductData } = useProductData()
  const [form, setForm] = useState({ 
    sparePartName: '', sparePartCode: '', 
    category: '', productGroup: '', product: '', 
    hsn: '', description: '' 
  })
  const [loading, setLoading] = useState(false)

  const filteredGroups = getGroups(form.category)
  const filteredProducts = getProducts(form.category, form.productGroup)

  // When category changes, filter the groups
  const handleCategoryChange = (e) => {
    setForm(f => ({ ...f, category: e.target.value, productGroup: '', product: '' }))
  }

  // When group changes, filter the products
  const handleGroupChange = (e) => {
    setForm(f => ({ ...f, productGroup: e.target.value, product: '' }))
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.spareParts.create(form)
      alert('Spare Part added successfully!')
      navigate('/spare-part-list')
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Spare Parts</h1>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6">Add Spare Part</h2>

        <BulkUploadUI 
          type="spareParts" 
          fields={['sparePartName', 'sparePartCode', 'category', 'productGroup', 'product', 'hsn', 'description']} 
          onComplete={() => navigate('/spare-part-list')} 
        />

        {loadingProductData ? (
          <div className="mb-5 text-sm text-gray-500 font-medium animate-pulse flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border-2 border-orange-200 border-t-orange-500 animate-spin" />
            Loading system data...
          </div>
        ) : categories.length === 0 && (
          <div className="mb-5 p-3 bg-amber-50 border border-amber-200 rounded text-sm text-amber-700 flex items-center gap-2">
            <span className="text-lg">⚠</span>
            <span>
              No product categories found.{' '}
              <button type="button" onClick={() => navigate('/product-category-list')} className="underline font-bold hover:text-amber-800 transition-colors">Add categories first</button>
              {' '}before adding spare parts.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Cascading dropdowns */}
          <div className="grid grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Product Category <span className="text-red-500">*</span></label>
              <SearchableSelect required value={form.category} onChange={handleCategoryChange}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select Category</option>
                {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">
                Product Group
                {form.category && filteredGroups.length === 0 && (
                  <span className="text-orange-500 text-xs ml-2">(No groups)</span>
                )}
              </label>
              <SearchableSelect required value={form.productGroup} onChange={handleGroupChange}
                disabled={!form.category}
                className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${!form.category ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <option value="">{form.category ? 'Select Group' : '— Select category first —'}</option>
                {filteredGroups.map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
              </SearchableSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">
                Product Model
                {form.productGroup && filteredProducts.length === 0 && (
                  <span className="text-orange-500 text-xs ml-2">(No products)</span>
                )}
              </label>
              <SearchableSelect required value={form.product} onChange={set('product')}
                disabled={!form.productGroup}
                className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${!form.productGroup ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <option value="">{form.productGroup ? 'Select Product' : '— Select group first —'}</option>
                {filteredProducts.map(p => <option key={p._id} value={p.productName}>{p.productName}</option>)}
              </SearchableSelect>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Spare Part Name <span className="text-red-500">*</span></label>
              <input type="text" required value={form.sparePartName} onChange={set('sparePartName')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Spare Part Code <span className="text-red-500">*</span></label>
              <input type="text" required value={form.sparePartCode} onChange={set('sparePartCode')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">HSN Code</label>
              <input type="text" value={form.hsn} onChange={set('hsn')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          <div className="mb-6">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Description</label>
              <textarea value={form.description} onChange={set('description')} rows={3}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white resize-none" />
            </div>
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={loading} className="px-8 py-2 text-white font-medium rounded text-sm disabled:opacity-50" style={{ background: '#0a2d5e' }}>
              {loading ? 'Saving...' : 'SUBMIT'}
            </button>
            <button type="button" onClick={() => navigate('/spare-part-list')} className="px-6 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
