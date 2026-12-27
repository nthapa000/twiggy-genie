import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import { search } from '@/svc/catalog'

// seen live: "no i wanted frm jnct dosa" ended with "Dosa Junction 97 isn't open"
describe('a place asked for by name', () => {
  test('a guessed cuisine does not hide it', async () => {
    const u = await person()
    const r = await search(db, u, { query: 'kadai paneer dosa junction 97', cuisine: 'South Indian' })
    expect(r.restaurants.map((x) => x.name)).toEqual(['Dosa Junction 97'])
    expect(r.restaurants[0]?.dishes.every((d) => d.name.startsWith('Kadai Paneer'))).toBe(true)
  })
  test('the short form jnct still finds it', async () => {
    const u = await person()
    const r = await search(db, u, { query: 'kadai paneer jnct dosa' })
    expect(r.restaurants.map((x) => x.name)).toContain('Dosa Junction 97')
    expect(r.restaurants.every((x) => x.name.startsWith('Dosa Junction'))).toBe(true)
  })
  test('a dish it does not sell is said plainly, and it is not called closed', async () => {
    const u = await person()
    const r = await search(db, u, { query: 'prawn biryani dosa junction 97' })
    expect(r.restaurants).toEqual([])
    expect(r.message).toContain('Dosa Junction 97 is open but has no')
    expect(r.alternatives.every((d) => d.restaurant)).toBe(true)
  })
})
