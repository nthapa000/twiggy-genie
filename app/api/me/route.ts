import { update } from '@/svc/auth'
import { api, open } from '@/svc/http'

export const GET = api(async ({ u }) => ({ user: open(u) }))
export const PATCH = api(async ({ db, u, body }) => ({ user: open(await update(db, u.id, body)) }))
