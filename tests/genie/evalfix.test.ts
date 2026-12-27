// faults the first eval run found
import { simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import type { Event } from '@/genie/events'
import { turn } from '@/genie/turn'
import { mint } from '@/svc/auth'
import { view } from '@/svc/cart'
import { menus } from '@/svc/catalog'

const all = await menus(db)
const dish = all.filter((m) => m.place.city === 'Bengaluru' && m.place.open)[0]!.dishes[0]!

async function say(text: string) {
  const u = await person()
  const token = await mint(db, u.id, 'mcp', 1)
  await turn({ db, u, token, text, models: [], emit: () => {} })
  return view(db, u)
}

describe('a number after the order word', () => {
  test('order 12 of a dish puts 12 in the cart', async () => {
    const c = await say(`order 12 ${dish.name}`)
    expect(c.lines[0]?.quantity).toBe(12)
  })
})

test('a model that only calls tools still leaves an answer', async () => {
  const usage = {
    inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
    outputTokens: { total: 1, text: 1, reasoning: undefined },
  }
  let n = 0
  const model = new MockLanguageModelV4({
    doStream: async () => {
      const chunks = []
      if (n++ === 0) chunks.push({ type: 'tool-call' as const, toolCallId: 'c1', toolName: 'view_cart', input: '{}' })
      const reason = n === 1 ? ('tool-calls' as const) : ('stop' as const)
      chunks.push({ type: 'finish' as const, finishReason: { unified: reason, raw: undefined }, usage })
      return { stream: simulateReadableStream({ chunks }) }
    },
  })
  const u = await person()
  const token = await mint(db, u.id, 'mcp', 1)
  const out: Event[] = []
  const models = [{ name: 'm', model }]
  await turn({ db, u, token, text: 'show my cart', models, emit: (e) => out.push(e) })
  expect(out.some((e) => e.type === 'text' && e.text.length > 0)).toBe(true)
})
