import type { Metadata } from 'next'
import Link from 'next/link'
import { db } from '@/db/client'
import { picks, shared } from '@/svc/share'
import { rupees } from '@/ui/api'
import { Food } from '@/ui/mark'
import { Page } from '@/ui/shell'

export const metadata: Metadata = { title: 'A shared cart' }
// built when asked, never during the build, because it reads the database
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ d?: string }> }

// read only. It changes nothing and shows nothing about who sent it
export default async function Shared({ searchParams }: Props) {
  const c = await shared(await db(), picks((await searchParams).d))
  return (
    <Page at="/cart" title="A shared cart">
      {c ? (
        <>
          <p className="mb-3 font-head text-2xl font-bold">From {c.place}</p>
          <ul className="divide-y divide-line border-y border-line">
            {c.lines.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-3">
                <Food type={l.type} />
                <span className="flex-1">
                  {l.qty} × {l.name}
                </span>
                <span className="font-semibold">{rupees(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between font-head text-2xl font-bold">
            <span>Total</span> <span>{rupees(c.total)}</span>
          </p>
          <p className="mt-2 text-soft">
            Prices are today&apos;s. This list has not been checked against your allergies or diet.
          </p>
        </>
      ) : (
        <p>This link has no dishes we know.</p>
      )}
      <Link href="/" className="mt-6 inline-block rounded bg-mango px-6 py-2.5 font-semibold">
        Order on Twiggy Genie
      </Link>
    </Page>
  )
}
