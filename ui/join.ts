import { tidy } from '@/core/tidy'
import type { Event } from '@/genie/events'

// a model sends its words in pieces: keep them in one paragraph
export function join(list: Event[], e: Event): Event[] {
  const last = list.at(-1)
  if (e.type === 'text' && last?.type === 'text')
    return [...list.slice(0, -1), { ...last, text: tidy(last.text + e.text) }]
  return [...list, e]
}
