import type { Metadata } from 'next'
import { Account } from '@/ui/account'
import { Page } from '@/ui/shell'

export const metadata: Metadata = { title: 'Make an account' }

export default function Signup() {
  return (
    <Page at="/me" title="Make an account">
      <Account join />
    </Page>
  )
}
