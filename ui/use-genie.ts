'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CartView, Event } from '@/genie/events'
import { call } from './api'
import { join } from './join'

export type Turn = { id: number; you: string; events: Event[] }
const EMPTY: CartView = { restaurant: null, lines: [], total: 0, eta_min: 0 }

// reads one JSON event per line, as each arrives
async function lines(res: Response, take: (e: Event) => void) {
  const reader = res.body?.getReader()
  if (!reader) return
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    buf += dec.decode(value, { stream: !done })
    const parts = buf.split('\n')
    buf = parts.pop() ?? ''
    for (const p of parts) if (p) take(JSON.parse(p) as Event)
    if (done) return
  }
}

export function useGenie() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [cart, setCart] = useState<CartView>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [city, setCity] = useState('')
  const [fixed, setFixed] = useState(false)
  const chat = useRef<string | undefined>(undefined)
  const next = useRef(0)

  // someone who comes back still has their cart. A new visitor has none
  useEffect(() => {
    call<CartView>('/api/cart')
      .then(setCart)
      .catch(() => {})
    call<{ user: { city: string; guest: boolean } }>('/api/me')
      .then((r) => {
        setCity(r.user.city)
        setFixed(!r.user.guest)
      })
      .catch(() => {})
  }, [])

  const send = useCallback(
    async (path: string, body: Record<string, unknown>, you: string) => {
      setBusy(true)
      setError('')
      const id = ++next.current
      setTurns((t) => [...t, { id, you, events: [] }])
      const add = (e: Event) => setTurns((t) => t.map((x) => (x.id === id ? { ...x, events: join(x.events, e) } : x)))
      try {
        const res = await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...body, chat: chat.current, ...(city ? { city } : {}) }),
        })
        if (!res.ok) throw new Error(((await res.json()) as { message?: string }).message)
        await lines(res, (e) => {
          if (e.type === 'start') chat.current = e.chat
          if (e.type === 'cart') setCart(e.cart)
          if (e.type === 'order') setCart(EMPTY)
          add(e)
        })
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : 'Could not reach the kitchen. Try again.')
      } finally {
        setBusy(false)
      }
    },
    [city],
  )

  return {
    turns,
    cart,
    busy,
    error,
    city,
    setCity,
    fixed,
    say: (text: string) => send('/api/genie', { text }, text),
    yes: (confirmation_id: string) => send('/api/genie/confirm', { confirmation_id }, 'Yes'),
    press: (body: Record<string, unknown>, you: string) => send('/api/genie/press', body, you),
  }
}
export type Genie = ReturnType<typeof useGenie>
