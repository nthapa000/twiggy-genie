import { api } from '@/svc/http'
import { track } from '@/svc/order'

export const GET = api(async ({ db, u, p }) => track(db, u, p.id))
