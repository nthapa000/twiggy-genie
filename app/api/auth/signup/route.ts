import { signup } from '@/svc/auth'
import { carry } from '@/svc/cart'
import { api, open, setCookie } from '@/svc/http'

export const POST = api(
  async ({ db, body, u }) => {
    const { user, token } = await signup(db, body)
    if (u) await carry(db, u, user)
    return Response.json({ ok: true, user: open(user) }, { headers: setCookie(token) })
  },
  { open: true, max: ['signup', 20, 3600] },
)
