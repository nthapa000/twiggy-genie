import type { Db } from '@/db/client'
import { guest, logout, mint, update, who } from '@/svc/auth'
import type { User } from '@/svc/auth'
import { caller, setCookie } from '@/svc/http'
import { hit } from '@/svc/limit'
import { Oops } from '@/svc/oops'
import type { Choice } from './agent'
import type { Event } from './events'
import type { Press } from './press'
import { turn } from './turn'

type Ask = { text: string; chat?: string; confirm?: string; press?: Press }
const DAILY = 500
// one address may not use up the day for everyone
const PER_IP = 100

// a signed-in person, or a fresh guest so anyone can try at once
async function person(db: Db, req: Request, token: string, city: unknown) {
  const u = token ? await who(db, token) : null
  if (u) {
    // only a guest follows the city picker. An account keeps what its owner saved
    const move = u.kind === 'demo' && typeof city === 'string' && city && city !== u.city
    return { u: move ? await update(db, u.id, { city }) : u, head: {} }
  }
  await hit(db, `guest:${caller(req)}`, 20, 3600)
  const g = await guest(db, { city })
  return { u: g.user, head: setCookie(g.token, 7) }
}

// past the daily cap, models rest and ordering still works without them
async function underCap(db: Db, models: Choice[], from: string) {
  try {
    await hit(db, `genie:ip:${from}`, Number(process.env.GENIE_IP_CAP) || PER_IP, 86400)
    await hit(db, 'genie:all', Number(process.env.GENIE_DAILY_CAP) || DAILY, 86400)
    return models
  } catch (e) {
    if (e instanceof Oops) return []
    throw e
  }
}

export async function reply(db: Db, req: Request, cookie: string, a: Ask & { city?: unknown }, models: Choice[]) {
  const { u, head } = await person(db, req, cookie, a.city)
  // buttons cost nothing to answer, so only words count against the limits
  const words = !a.confirm && !a.press
  if (words) await hit(db, `genie:${u.id}`, 20, 60)
  const use = words ? await underCap(db, models, caller(req)) : []
  return stream(db, u, a, use, head)
}

// one JSON event per line, sent as each thing happens
function stream(db: Db, u: User, a: Ask, models: Choice[], head: Record<string, string>) {
  const bytes = new TextEncoder()
  const body = new ReadableStream({
    async start(out) {
      const emit = (e: Event) => out.enqueue(bytes.encode(`${JSON.stringify(e)}\n`))
      // a short-lived key, so Genie comes in through the same door as any agent
      const token = await mint(db, u.id, 'mcp', 1 / 48)
      try {
        await turn({ db, u, token, text: a.text, chatId: a.chat, confirmId: a.confirm, press: a.press, models, emit })
      } catch (e) {
        console.error('genie', e)
        emit({
          type: 'text',
          text: e instanceof Oops ? e.message : 'Something broke on our side. Nothing was ordered. Try again.',
        })
      } finally {
        await logout(db, token)
        out.close()
      }
    },
  })
  return new Response(body, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', ...head },
  })
}
