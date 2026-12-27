import { api } from '@/svc/http'
import { track } from '@/svc/order'

export const maxDuration = 300
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

// pushes the order's stage each time it changes. Ends when the food arrives
export const GET = api(async ({ db, u, p, req }) => {
  const first = await track(db, u, p.id)
  const enc = new TextEncoder()
  let gone = false
  const body = new ReadableStream<Uint8Array>({
    cancel() {
      gone = true
    },
    async start(c) {
      let last = ''
      let t = first
      const end = Date.now() + 280_000
      while (!gone && !req.signal.aborted && Date.now() < end) {
        if (t.status !== last) c.enqueue(enc.encode(`data: ${JSON.stringify(t)}\n\n`))
        last = t.status
        if (last === 'DELIVERED' || last === 'CANCELLED') break
        await wait(2000)
        t = await track(db, u, p.id)
      }
      if (!gone && !req.signal.aborted) c.close()
    },
  })
  return new Response(body, {
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform' },
  })
})
