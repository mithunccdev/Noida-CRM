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
  const [loadingProductData, setLoadingProductData] = useState(true)

  useEffect(() => {
    Promise.all([
      api.productCategories.list(),
      api.productGroups.list(),
      api.products.list(),
      api.spareParts.list(),
    ])
      .then(([cats, grps, prods, spares]) => {
        setCategories(cats.filter(c => c.status === 'Active'))
        setAllGroups(grps.filter(g => g.status === 'Active'))
        setAllProducts(prods.filter(p => !p.status || p.status === 'Active'))
        setAllSpareParts(spares.filter(s => !s.status || s.status === 'Active'))
      })
      .catch(console.error)
      .finally(() => setLoadingProductData(false))
  }, [])

  /** Returns groups that belong to the given category name */
  const getGroups = (categoryName) => {
    if (!categoryName) return []
    return allGroups.filter(g => g.category === categoryName)
  }

  /** Returns products that match the selected category & group. */
  const getProducts = (categoryName, groupName) => {
    let list = allProducts
    if (categoryName) list = list.filter(p => p.category === categoryName)
    if (groupName) list = list.filter(p => p.productGroup === groupName)
    return list
  }

  /** Returns spare parts that match the selected category, group & product */
  const getSpareParts = (categoryName, groupName, productName) => {
    let list = allSpareParts
    if (categoryName) list = list.filter(s => s.category === categoryName)
    if (groupName) list = list.filter(s => s.productGroup === groupName)
    if (productName) list = list.filter(s => s.product === productName)
    return list
  }

  return { categories, allGroups, allProducts, allSpareParts, getGroups, getProducts, getSpareParts, loadingProductData }
}
