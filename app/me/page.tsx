import type { Metadata } from 'next'
import { Profile } from '@/ui/profile'
import { Page } from '@/ui/shell'

export const metadata: Metadata = { title: 'You' }

export default function Me() {
  return (
    <Page at="/me" title="You">
      <Profile />
    </Page>
  )
}
