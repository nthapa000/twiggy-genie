import type { Metadata } from 'next'
import { Page } from '@/ui/shell'
import { Track } from '@/ui/track'

export const metadata: Metadata = { title: 'Your order' }

export default async function One({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <Page at="/orders" title="Your order">
      <Track id={id} />
    </Page>
  )
}
