import { api } from '@/svc/http'
import { hit } from '@/svc/limit'
import { hear } from '@/svc/voice'

const key = () => process.env.SARVAM_API_KEY ?? ''

// the screen shows a mic only when there is a key behind it
export const GET = api(async () => ({ on: Boolean(key()) }), { open: true })

export const POST = api(
  async ({ db, body }) => {
    // a ceiling for everyone, because every clip costs money
    await hit(db, 'voice:all', 500, 86400)
    return hear(body, key())
  },
  { open: true, max: ['hear', 10, 60] },
)
