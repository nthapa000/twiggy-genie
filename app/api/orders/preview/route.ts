import { api } from '@/svc/http'
import { preview } from '@/svc/order'

export const POST = api(async ({ db, u }) => preview(db, u))
