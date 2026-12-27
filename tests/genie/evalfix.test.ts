// faults the first eval run found
import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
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
