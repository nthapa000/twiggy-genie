import { describe, expect, test } from 'vitest'
import { choices } from '@/genie/models'

const names = (env: Record<string, string>) => choices(env).map((c) => c.name)

describe('which models Genie tries', () => {
  test('with no key there is no model, and ordering still works without one', () => expect(names({})).toEqual([]))
  test('an OpenAI key is the first choice', () =>
    expect(names({ OPENAI_API_KEY: 'k', GROQ_API_KEY: 'k' })[0]).toBe('gpt-6-luna'))
  test('only models with a key are kept', () => expect(names({ GROQ_API_KEY: 'k' })).toEqual(['openai/gpt-oss-120b']))
  test('the order can be set, and a bad entry is skipped', () =>
    expect(names({ OPENAI_API_KEY: 'k', GENIE_MODELS: 'nobody:x, openai:gpt-6.1-terra' })).toEqual(['gpt-6.1-terra']))
})
