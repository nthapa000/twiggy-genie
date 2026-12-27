import { z } from 'zod'
import { api } from '@/svc/http'
import { parse } from '@/svc/oops'
import { history, place } from '@/svc/order'

const input = z.object({ confirmation_id: z.string().max(60) })

export const GET = api(async ({ db, u }) => ({ orders: await history(db, u) }))
export const POST = api(async ({ db, u, body }) => place(db, u, parse(input, body).confirmation_id))
