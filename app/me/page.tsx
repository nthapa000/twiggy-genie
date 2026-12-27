import type { Metadata } from 'next'
import { Profile } from '@/ui/profile'
import { Page } from '@/ui/shell'

export const metadata: Metadata = { title: 'Profile' }

export default function Me() {
  return (
    <Page at="/me" title="Profile">
      <Profile />
    </Page>
  )
}
