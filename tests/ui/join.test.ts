import { expect, test } from 'vitest'
import type { Event } from '@/genie/events'
import { join } from '@/ui/join'

const feed = (events: Event[]) => events.reduce(join, [] as Event[])
const say = (text: string): Event => ({ type: 'text', text })

test('a reply that arrives in pieces reads as one paragraph', () => {
  expect(feed([say('Te'), say('ek'), say('ha'), say(' Chicken')])).toEqual([say('Teekha Chicken')])
})
test('anything in between starts a new paragraph', () => {
  const trace: Event = { type: 'trace', text: 'Searched', ok: true }
  expect(feed([say('One.'), trace, say('Two.')])).toEqual([say('One.'), trace, say('Two.')])
})
