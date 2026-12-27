'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { call, rupees, words } from './api'

type Row = { order_id: string; restaurant: string; total: number; placed_at: string; status: string }

export function Orders() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [note, setNote] = useState('')
  useEffect(() => {
    call<{ orders: Row[] }>('/api/orders')
      .then((r) => setRows(r.orders))
      .catch((e: Error) => setNote(e.message))
  }, [])

  if (note) return <p>{note} Order something first, or log in.</p>
  if (!rows) return <p className="text-soft">Loading your orders…</p>
  if (!rows.length)
    return (
      <p>
        No orders yet.{' '}
        <Link href="/" className="underline">
          Say what you want to eat.
        </Link>
      </p>
    )
  return (
    <ul className="divide-y divide-line">
      {rows.map((o) => (
        <li key={o.order_id}>
          <Link href={`/orders/${o.order_id}`} className="flex flex-wrap justify-between gap-2 py-3">
            <span className="font-head text-xl font-semibold">{o.restaurant}</span>
            <span className="text-soft capitalize">
              {words(o.status)}, {new Date(o.placed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
            <span className="font-bold">{rupees(o.total)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
