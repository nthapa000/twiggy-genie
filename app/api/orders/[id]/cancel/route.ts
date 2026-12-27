import { api } from '@/svc/http'
import { cancel } from '@/svc/order'

export const POST = api(async ({ db, u, p }) => cancel(db, u, p.id ?? ''))
