import type { Metadata } from 'next'
import { Connect } from '@/ui/connect'
import { Page } from '@/ui/shell'

export const metadata: Metadata = { title: 'Connect' }

export default function Setup() {
  return (
    <Page at="/connect" title="Connect your agent">
      <Connect />
    </Page>
  )
}
