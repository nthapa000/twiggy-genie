'use client'
import { useEffect, useRef, useState } from 'react'
import { call, rupees, words } from './api'

type Step = { stage: string; done: boolean }
type Order = {
  status: string
  restaurant: string
  total: number
  eta_min: number
  left_min: number
  can_cancel: boolean
  timeline: Step[]
}

// the order's stages, pushed by the server as they change
export function Track({ id }: { id: string }) {
  const [o, setO] = useState<Order | null>(null)
  const [note, setNote] = useState('')
  const box = useRef<HTMLElement>(null)
  // it grows once the first stage arrives, so bring it into view then
  const ready = o !== null
  // braces matter: an effect's return value is run as its cleanup
  useEffect(() => {
    box.current?.scrollIntoView({ block: 'nearest' })
  }, [ready])

  useEffect(() => {
    const feed = new EventSource(`/api/orders/${id}/stream`)
    feed.onmessage = (m) => {
      const t = JSON.parse(m.data as string) as Order
      setO(t)
      if (t.status === 'DELIVERED' || t.status === 'CANCELLED') feed.close()
    }
    feed.onerror = () => setNote('Lost the live updates. Reload to see where it is.')
    return () => feed.close()
  }, [id])

  async function cancel() {
    try {
      setO(await call<Order>(`/api/orders/${id}/cancel`, 'POST'))
      setNote('Cancelled. Nothing will be charged.')
    } catch (e) {
      setNote((e as Error).message)
    }
  }

  if (!o) return <p className="text-soft">{note || 'Finding your order…'}</p>
  return (
    <section ref={box} aria-label="Order progress" className="border-y border-dashed border-mute py-4">
      <p className="font-head text-2xl font-bold capitalize" aria-live="polite">
        {words(o.status)}
      </p>
      <p className="text-soft">
        {o.restaurant}, {rupees(o.total)}
        {o.status === 'DELIVERED' || o.status === 'CANCELLED' ? '.' : `, about ${o.left_min} min left.`} Demo clock, so
        it moves fast.
      </p>
      {o.status !== 'CANCELLED' && (
        <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          {o.timeline.map((s) => (
            <li key={s.stage} className={`capitalize ${s.done ? 'font-semibold' : 'text-soft'}`}>
              <span
                aria-hidden
                className={`mr-1.5 inline-block size-2.5 rounded-full ${s.done ? 'bg-ink' : 'bg-mute'}`}
              />
              {words(s.stage)}
            </li>
          ))}
        </ol>
      )}
      {o.can_cancel && (
        <button type="button" onClick={cancel} className="mt-3 underline">
          Cancel order
        </button>
      )}
      {note && (
        <p role="status" className="mt-2">
          {note}
        </p>
      )}
    </section>
  )
}
