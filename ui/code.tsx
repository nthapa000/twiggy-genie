'use client'
import { useState } from 'react'

// a block to paste, with a button so nobody has to select it by hand
export function Code({ children }: { children: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(children)
    setDone(true)
    setTimeout(() => setDone(false), 1500)
  }
  return (
    <div className="mt-2">
      <pre tabIndex={0} className="overflow-x-auto rounded-t bg-ink p-4 text-sm text-page">
        {children}
      </pre>
      <button type="button" onClick={copy} className="w-full rounded-b border-2 border-ink py-1 font-semibold">
        {done ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}
