import type { Metadata } from 'next'
import { Account } from '@/ui/account'
import { Page } from '@/ui/shell'

export const metadata: Metadata = { title: 'Log in' }

export default function Login() {
  return (
    <Page at="/me" title="Log in">
      <Account join={false} />
    </Page>
  )
}
