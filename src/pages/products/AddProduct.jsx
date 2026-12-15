import SearchableSelect from '../../components/SearchableSelect'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import BulkUploadUI from '../../components/BulkUploadUI'

import { useProductData } from '../../hooks/useProductData'

const TAX_GROUPS = [
  { value: 't0', label: 't0 (0%)' },
  { value: 't5', label: 't5 (5%)' },
  { value: 't12', label: 't12 (12%)' },
  { value: 't18', label: 't18 (18%)' },
  { value: 't28', label: 't28 (28%)' },
]

export default function AddProduct() {
  const navigate = useNavigate()
  const { categories, getGroups, loadingProductData } = useProductData()
  const [form, setForm] = useState({
    productName: '',
    modelNo: '',
    category: '',
    productGroup: '',
    hsn: '',
    mrp: '',
    dp: '',
    ewp: '',
    warrantyMonths: '',
    taxGroup: '',
    description: '',
  })
  const [loading, setLoading] = useState(false)

  const filteredGroups = getGroups(form.category)

  // When category changes, filter the groups
  const handleCategoryChange = (e) => {
    setForm(f => ({ ...f, category: e.target.value, productGroup: '' })) // reset group
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.products.create(form)
      alert('Product added successfully!')
      navigate('/product-list')
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Products</h1>
      <div className="bg-white rounded shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-6">Add Product</h2>

        <BulkUploadUI 
          type="products" 
          fields={['productName', 'modelNo', 'hsn', 'category', 'productGroup', 'mrp', 'dp', 'ewp', 'warrantyMonths', 'taxGroup', 'description']}
          templateNote="warrantyMonths: e.g. 12 = 1 year · taxGroup: t18 = 18%, t5 = 5%"
          onComplete={() => navigate('/product-list')} 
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
              {' '}before adding products.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-3 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Product Name <span className="text-red-500">*</span></label>
              <input type="text" required value={form.productName} onChange={set('productName')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Model No / SKU <span className="text-red-500">*</span></label>
              <input type="text" required value={form.modelNo} onChange={set('modelNo')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">HSN Code</label>
              <input type="text" value={form.hsn} onChange={set('hsn')}
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
          </div>

          {/* Cascading dropdowns */}
          <div className="grid grid-cols-2 gap-6 mb-5">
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
                  <span className="text-orange-500 text-xs ml-2">(No groups for this category)</span>
                )}
              </label>
              <SearchableSelect value={form.productGroup} onChange={set('productGroup')}
                disabled={!form.category}
                className={`border border-gray-300 rounded px-2 py-2 text-sm bg-white ${!form.category ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <option value="">{form.category ? 'Select Group' : '— Select category first —'}</option>
                {filteredGroups.map(g => <option key={g._id} value={g.name}>{g.name}</option>)}
              </SearchableSelect>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">MRP <span className="text-red-500">*</span></label>
              <input type="number" min="0" step="0.01" required value={form.mrp} onChange={set('mrp')} placeholder="0.00"
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">DP <span className="text-red-500">*</span></label>
              <input type="number" min="0" step="0.01" required value={form.dp} onChange={set('dp')} placeholder="0.00"
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">EWP <span className="text-red-500">*</span></label>
              <input type="number" min="0" step="0.01" required value={form.ewp} onChange={set('ewp')} placeholder="0.00"
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">
                Warranty (Months) <span className="text-red-500">*</span>
              </label>
              <input type="number" min="0" step="1" required value={form.warrantyMonths} onChange={set('warrantyMonths')} placeholder="e.g. 12 = 1 year"
                className="border border-gray-300 rounded px-2 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-500">Tax Group <span className="text-red-500">*</span></label>
              <SearchableSelect required value={form.taxGroup} onChange={set('taxGroup')}
                className="border border-gray-300 rounded px-2 py-2 text-sm bg-white">
                <option value="">Select Tax Group</option>
                {TAX_GROUPS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </SearchableSelect>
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
            <button type="button" onClick={() => navigate('/product-list')} className="px-6 py-2 text-gray-600 rounded text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
