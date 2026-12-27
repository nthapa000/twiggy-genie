import { hasToolCall, isStepCount, streamText, tool } from 'ai'
import type { LanguageModel, ModelMessage, ToolSet } from 'ai'
import { z } from 'zod'
import { tidy } from '@/core/tidy'
import { allowed } from './gate'
import { say, use } from './session'
import type { Session } from './session'

export type Choice = { name: string; model: LanguageModel }
export type Spent = { model: string; tokIn: number; tokOut: number }
const STEPS = 8

const askUser = tool({
  description:
    'Ask the person one short question with up to 4 tap choices, when you cannot act without it. It ends your turn.',
  inputSchema: z.object({ question: z.string().max(200), options: z.array(z.string().max(40)).max(4).default([]) }),
})

// the server's tools as the model sees them: fewer, and always through the gate
function toolsFor(s: Session, mayAsk: boolean): ToolSet {
  const own = Object.entries(s.shop.tools)
    .filter(([name]) => allowed(name, s.text))
    .map(([name, t]) => [
      name,
      { ...t, toModelOutput: undefined, execute: (args: unknown) => use(s, name, args as Record<string, unknown>) },
    ])
  return { ...Object.fromEntries(own), ...(mayAsk ? { ask_user: askUser } : {}) } as ToolSet
}

// tries the models in order. Once a tool has run, the message is not replayed, so nothing happens twice
export async function run(
  s: Session,
  models: Choice[],
  system: string,
  messages: ModelMessage[],
  mustAsk: boolean,
): Promise<Spent | null> {
  const mayAsk = !s.asked
  for (const { name, model } of models) {
    const spent = { model: name, tokIn: 0, tokOut: 0 }
    const before = { tools: s.tools, spoken: s.spoken.length }
    let asked = false
    try {
      const result = streamText({
        model,
        system,
        messages,
        tools: toolsFor(s, mayAsk),
        stopWhen: [isStepCount(STEPS), hasToolCall('ask_user')],
        prepareStep: ({ stepNumber }) =>
          mustAsk && stepNumber === 0 ? { toolChoice: { type: 'tool', toolName: 'ask_user' } } : undefined,
        // short answers need little thought, and the person is waiting
        providerOptions: { openai: { reasoningEffort: 'low' } },
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(45_000),
        onError: () => undefined,
      })
      for await (const part of result.fullStream) {
        if (part.type === 'error') throw part.error
        if (part.type === 'text-delta') say(s, part.text)
        if (part.type === 'tool-call' && part.toolName === 'ask_user') {
          const q = askUser.inputSchema as z.ZodType<{ question: string; options: string[] }>
          const { question, options } = q.parse(part.input)
          s.emit({ type: 'ask', question: tidy(question), options })
          s.spoken += tidy(question)
          asked = true
          // the next yes answers this question, not an older card
          s.pending = null
        }
        if (part.type === 'finish-step') {
          spent.tokIn += part.usage.inputTokens ?? 0
          spent.tokOut += part.usage.outputTokens ?? 0
        }
      }
      s.asked = asked
      // tools alone can end a turn, and the person must still hear something
      if (!asked && s.spoken.length === before.spoken)
        say(s, 'That step is done. Tell me which dish you would like, or what to change.')
      return spent
    } catch (e) {
      console.warn(`model ${name} failed:`, e instanceof Error ? e.message : e)
      if (s.tools > before.tools || s.spoken.length > before.spoken) {
        say(s, ' I lost the connection after that step. What you see on screen is correct.')
        return spent
      }
    }
  }
  return null
}
