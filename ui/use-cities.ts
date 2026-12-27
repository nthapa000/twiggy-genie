'use client'
import { useEffect, useState } from 'react'
import { call } from './api'

export function useCities() {
  const [list, setList] = useState<string[]>([])
  useEffect(() => {
    call<{ cities: string[] }>('/api/cities')
      .then((r) => setList(r.cities))
      .catch(() => {})
  }, [])
  return list
}
