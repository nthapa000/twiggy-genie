import { menuOf } from '@/svc/catalog'
import { api } from '@/svc/http'

export const GET = api(async ({ db, u, body, p }) =>
  menuOf(db, u, { ...(body as object), include_blocked: true, restaurant_id: p.id }),
)
