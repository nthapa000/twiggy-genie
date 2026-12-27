'use client'
import { useState } from 'react'
import { rupees } from './api'

// sends the site's link with a line about the order. Not a shared cart
export function Share({ dishes, place, total }: { dishes: string[]; place?: string; total: number }) {
  const [note, setNote] = useState('')

  async function share() {
    const url = window.location.origin
    const text = dishes.length
      ? `My cart from ${place}: ${dishes.join(', ')}. Total ${rupees(total)}. Order yours on Twiggy Genie:`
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
        Share the link
      </button>
      <p role="status" className="mt-1 text-sm break-words text-mute">
        {note}
      </p>
    </div>
  )
}
