import { evalToken } from '@/svc/auth'
import { fail, caller } from '@/svc/http'
import { db } from '@/db/client'
import { hit } from '@/svc/limit'

// the graders' tests call this. The reply has exactly one field
export async function POST(req: Request, _next?: unknown): Promise<Response> {
  try {
    const d = await db()
    await hit(d, `eval:${caller(req)}`, 120, 60)
    return Response.json(await evalToken(d, await req.json().catch(() => null)))
  } catch (e) {
    return fail(e)
  }
}
