import Link from 'next/link'
import type { ReactNode } from 'react'
import { Mark } from './mark'

const LINKS = [
  ['/', 'Order'],
  ['/orders', 'Orders'],
  ['/me', 'You'],
  ['/connect', 'Connect agent'],
] as const

export function Header({ at }: { at: string }) {
  return (
    <header className="flex flex-wrap items-center gap-x-12 gap-y-3 border-b border-line px-6 py-5">
      <Link href="/" className="flex items-center gap-2 font-head text-2xl font-extrabold">
        <Mark /> twiggy genie
      </Link>
      <nav aria-label="Main" className="flex flex-wrap gap-x-8 gap-y-1">
        {LINKS.map(([href, name]) => (
          <Link
            key={href}
            href={href}
            aria-current={at === href ? 'page' : undefined}
            className={`py-1 ${at === href ? 'font-semibold text-ink' : 'text-soft'}`}
          >
            {name}
          </Link>
        ))}
      </nav>
    </header>
  )
}

export function Page({ at, title, children }: { at: string; title: string; children: ReactNode }) {
  return (
    <>
      <Header at={at} />
      <main className="mx-auto max-w-2xl px-5 py-8">
        <h1 className="mb-6 font-head text-4xl font-bold">{title}</h1>
        {children}
      </main>
    </>
  )
}
