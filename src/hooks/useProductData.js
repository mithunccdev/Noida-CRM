import { useState, useEffect } from 'react'
import { api } from '../lib/api'

/**
 * Shared hook — loads product categories & groups from MongoDB once.
 * Provides a helper to get groups filtered by a selected category.
 *
 * Usage:
 *   const { categories, getGroups } = useProductData()
 *   const groups = getGroups(selectedCategory)
 */
export function useProductData() {
  const [categories, setCategories] = useState([])
  const [allGroups, setAllGroups] = useState([])
  const [allProducts, setAllProducts] = useState([])
  const [allSpareParts, setAllSpareParts] = useState([])
  const [sparePartProductMappings, setSparePartProductMappings] = useState([])
  const [loadingProductData, setLoadingProductData] = useState(true)

  useEffect(() => {
    Promise.all([
      api.productCategories.list(),
      api.productGroups.list(),
      api.products.list(),
      api.spareParts.list(),
      api.sparePartProductMappings.list().catch(() => []),
    ])
      .then(([cats, grps, prods, spares, mappings]) => {
        setCategories(cats.filter(c => c.status === 'Active'))
        setAllGroups(grps.filter(g => g.status === 'Active'))
        setAllProducts(prods.filter(p => !p.status || p.status === 'Active'))
        setAllSpareParts(spares.filter(s => !s.status || s.status === 'Active'))
        setSparePartProductMappings((mappings || []).filter(m => !m.status || m.status === 'Active'))
      })
      .catch(console.error)
      .finally(() => setLoadingProductData(false))
  }, [])

  const norm = (v) => String(v || '').trim().toLowerCase()

  /** Returns groups that belong to the given category name */
  const getGroups = (categoryName) => {
    if (!categoryName) return []
    const target = norm(categoryName)
    return allGroups.filter(g => norm(g.category) === target)
  }

  /** Returns products that match the selected category & group (case/whitespace insensitive). */
  const getProducts = (categoryName, groupName) => {
    let list = allProducts
    if (categoryName) {
      const cTarget = norm(categoryName)
      list = list.filter(p => norm(p.category) === cTarget)
    }
    if (groupName) {
      const gTarget = norm(groupName)
      list = list.filter(p => norm(p.productGroup) === gTarget)
    }
    return list
  }

  /** Returns spare parts mapped to the selected product via SparePartProductMapping (with fallback to legacy s.product) */
  const getSpareParts = (categoryName, groupName, productRef) => {
    if (productRef) {
      const matchedProd = allProducts.find(p => p.modelNo === productRef || p.productName === productRef)
      const prodNames = new Set([productRef, matchedProd?.productName, matchedProd?.modelNo].filter(Boolean))

      const mappedSpares = sparePartProductMappings.filter(
        m => prodNames.has(m.productModelNo) || prodNames.has(m.productName)
      )
      const mappedCodes = new Set(mappedSpares.map(m => m.sparePartCode).filter(Boolean))
      const mappedNames = new Set(mappedSpares.map(m => m.sparePartName).filter(Boolean))

      return allSpareParts.filter(s => {
        const mappingMatch =
          (s.sparePartCode && mappedCodes.has(s.sparePartCode)) ||
          (s.sparePartName && mappedNames.has(s.sparePartName))
        const legacyMatch = Boolean(s.product && prodNames.has(s.product))
        return mappingMatch || legacyMatch
      })
    }

    let list = allSpareParts
    if (categoryName) list = list.filter(s => s.category === categoryName)
    if (groupName) list = list.filter(s => s.productGroup === groupName)
    return list
  }

  return { categories, allGroups, allProducts, allSpareParts, sparePartProductMappings, getGroups, getProducts, getSpareParts, loadingProductData }
}
