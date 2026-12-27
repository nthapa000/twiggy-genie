import { google } from '@ai-sdk/google'
import { groq } from '@ai-sdk/groq'
import { openai } from '@ai-sdk/openai'
import { openrouter } from '@openrouter/ai-sdk-provider'
import type { LanguageModel } from 'ai'
import type { Choice } from './agent'

const BY: Record<string, { key: string; make: (id: string) => LanguageModel }> = {
  openai: { key: 'OPENAI_API_KEY', make: (id) => openai(id) },
  google: { key: 'GOOGLE_GENERATIVE_AI_API_KEY', make: (id) => google(id) },
  groq: { key: 'GROQ_API_KEY', make: (id) => groq(id) },
  openrouter: { key: 'OPENROUTER_API_KEY', make: (id) => openrouter(id) },
}
// first choice, then spares
const DEFAULT =
  'openai:gpt-6-luna,openai:gpt-6.1-terra,google:gemini-3.8-flash,google:gemini-3.5-flash-lite,groq:openai/gpt-oss-120b'

// only models whose key is set. With none, Genie still works without a model
export function choices(env: Record<string, string | undefined> = process.env): Choice[] {
  return (env.GENIE_MODELS || DEFAULT).split(',').flatMap((entry) => {
    const [by = '', ...rest] = entry.trim().split(':')
    const id = rest.join(':')
    const p = BY[by]
    return p && id && env[p.key] ? [{ name: id, model: p.make(id) }] : []
  })
}
