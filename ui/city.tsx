'use client'
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

type Props = { list: string[]; value: string; pick: (c: string) => void }

// our own list, because the system one cannot be styled
export function City({ list, value, pick }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // the list opens on the chosen city, and a press elsewhere closes it
  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>('[aria-current]')?.focus()
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  const close = () => {
    setOpen(false)
    box.current?.querySelector('button')?.focus()
  }
  // arrows walk the cities, Escape goes back
  const keys = (e: KeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') return close()
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const all = [...(box.current?.querySelectorAll<HTMLElement>('li button') ?? [])]
    const at = all.indexOf(document.activeElement as HTMLElement)
    all[(at + step + all.length) % all.length]?.focus()
  }

  return (
    <div
      ref={box}
      onKeyDown={keys}
      onBlur={(e) => e.relatedTarget && !box.current?.contains(e.relatedTarget) && setOpen(false)}
      className="relative mt-6 inline-block"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white py-2 pr-4 pl-4 hover:border-ink"
      >
        <span className="text-soft">Deliver in</span>
        <span className="font-semibold">{value}</span>
        <svg aria-hidden="true" viewBox="0 0 12 8" className={`w-3 transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>
      {open && (
        // it opens upwards, so the order box never covers it
        <ul className="rise absolute bottom-full left-0 z-20 mb-2 w-full min-w-48 rounded-2xl border border-line bg-white p-1 shadow-lg">
          {list.map((c) => (
            <li key={c}>
              <button
                type="button"
                aria-current={c === value || undefined}
                onClick={() => {
                  pick(c)
                  close()
                }}
                className="block w-full cursor-pointer rounded-xl px-3 py-2 text-left hover:bg-page aria-[current]:bg-ink aria-[current]:text-white"
              >
                {c}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
