import { api } from '@/svc/http'
import { hit } from '@/svc/limit'
import { say } from '@/svc/voice'

export const POST = api(
  async ({ db, body }) => {
    await hit(db, 'voice:all', 500, 86400)
    return say(body, process.env.SARVAM_API_KEY ?? '')
  },
  { open: true, max: ['say', 10, 60] },
)
