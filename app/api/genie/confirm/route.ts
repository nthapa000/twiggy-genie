import { z } from 'zod'
import { reply } from '@/genie/http'
import { api, cookieOf } from '@/svc/http'
import { parse } from '@/svc/oops'

export const maxDuration = 60
const body = z.object({ chat: z.string().max(40), confirmation_id: z.string().max(60) })

// the big yes button. It goes straight to the gate, no model in between
export const POST = api(
  ({ db, req, body: b }) => {
    const a = parse(body, b)
    return reply(db, req, cookieOf(req), { text: 'yes', chat: a.chat, confirm: a.confirmation_id }, [])
  },
  { open: true, max: ['press', 30, 60] },
)
