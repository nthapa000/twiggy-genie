import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import type { Event } from '@/genie/events'
import { turn } from '@/genie/turn'
import type { Press } from '@/genie/press'
import { mint } from '@/svc/auth'
import { view } from '@/svc/cart'
import { menus } from '@/svc/catalog'

// seen live: Kadai Paneer sat in the cart, then "make it 2" said it is not Jain
describe('a rule said after the dish was added', () => {
  test('the cart marks the dish and says why, and the panel is redrawn', async () => {
    const u = await person()
    const token = await mint(db, u.id, 'mcp', 1)
    const m = (await menus(db)).find((x) => x.place.name === 'Dosa Co 25')!
    const d = m.dishes.find((x) => x.name.startsWith('Kadai Paneer') && !x.jain)!
    let chatId: string | undefined
    const go = async (text: string, press?: Press) => {
      const out: Event[] = []
      await turn({ db, u, token, text, press, chatId, models: [], emit: (e) => out.push(e) })
      chatId = out.find((e) => e.type === 'start')?.chat ?? chatId
      return out
    }
    await go('add', { action: 'add', dish_id: d.id })
    expect((await view(db, u)).lines[0]?.problem).toBeUndefined()
    const said = await go('jain food only')
    const after = (await view(db, u)).lines[0]?.problem
    expect(after).toBe(`${d.name} is not Jain. You asked for Jain food.`)
    const drawn = said.findLast((e) => e.type === 'cart')
    expect(drawn?.type === 'cart' && drawn.cart.lines[0]?.problem).toBe(after)
    const more = await go('more', { action: 'set', dish_id: d.id, quantity: 2 })
    expect(more.some((e) => e.type === 'cart')).toBe(true)
  })
})
