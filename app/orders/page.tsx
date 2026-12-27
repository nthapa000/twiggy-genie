import type { Metadata } from 'next'
import { Orders } from '@/ui/orders'
import { Page } from '@/ui/shell'

export const metadata: Metadata = { title: 'Orders' }

export default function All() {
  return (
    <Page at="/orders" title="Orders">
      <Orders />
    </Page>
  )
}
