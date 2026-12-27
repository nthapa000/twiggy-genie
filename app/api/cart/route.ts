import { view } from '@/svc/cart'
import { api } from '@/svc/http'

export const GET = api(async ({ db, u }) => view(db, u))
