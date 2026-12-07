import { useState, useEffect } from 'react'
import { api } from '../lib/api'

export function useDealers() {
  const [dealers, setDealers] = useState([])
  const [loadingDealers, setLoading] = useState(true)

  useEffect(() => {
    api.dealers.list()
      .then(res => setDealers(res))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return { dealers, loadingDealers }
}
