'use client'
import { useState } from 'react'
import { cartLink } from '@/core/link'
import { rupees } from './api'

// sends a link that opens the same dishes, read only
type Line = { dish_id: string; name: string; quantity: number }

export function Share({ lines, place, total }: { lines: Line[]; place?: string; total: number }) {
  const [note, setNote] = useState('')

  async function share() {
    const url = window.location.origin + (lines.length ? cartLink(lines) : '')
    const list = lines.map((l) => `${l.quantity} × ${l.name}`).join(', ')
    const text = lines.length
      ? `My cart from ${place}: ${list}. Total ${rupees(total)}.`
      : 'Order food by saying it, on Twiggy Genie:'
    try {
      if (navigator.share) return await navigator.share({ title: 'Twiggy Genie', text, url })
      await navigator.clipboard.writeText(`${text} ${url}`)
      setNote('Link copied.')
    } catch (e) {
      // closing the share menu is not a failure
      if ((e as Error).name !== 'AbortError') setNote(`Copy this link: ${url}`)
    }
  }

  return (
    <div className="mt-4">
      <button type="button" onClick={share} className="w-full rounded border border-rim py-2 font-semibold">
        {lines.length ? 'Share my cart' : 'Share the link'}
      </button>
      <p role="status" className="mt-1 text-sm break-words text-mute">
        {note}
      </p>
    </div>
  )
}
