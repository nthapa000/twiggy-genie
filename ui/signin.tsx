'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { call } from './api'

export type Visitor = { guest: boolean; diet: string; allergens: string[]; city: string; budget: number | null }

// true for a visitor or a guest, false for someone with an account
export function useGuest(again?: unknown) {
  const [out, setOut] = useState<{ guest: boolean; me?: Visitor }>({ guest: false })
  useEffect(() => {
    call<{ user: Visitor }>('/api/me')
      .then((r) => setOut({ guest: r.user.guest, me: r.user }))
      .catch(() => setOut({ guest: true }))
  }, [again])
  return out
}

export function SignIn() {
  if (!useGuest().guest) return null
  return (
    <Link href="/login" className="rounded-full border border-ink px-4 py-1.5 font-semibold">
      Log in
    </Link>
  )
}
