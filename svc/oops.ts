import { randomBytes } from 'node:crypto'
import type { ZodType } from 'zod'

// every refusal: a code, a plain sentence, and what to do next
export class Oops extends Error {
  constructor(
    public code: string,
    message: string,
    public next = '',
    public extra: Record<string, unknown> = {},
    public status = 409,
  ) {
    super(message)
  }
}

// checks input and names the field that is wrong
export function parse<T>(s: ZodType<T>, v: unknown): T {
  if (v === null || typeof v !== 'object')
    throw new Oops('BAD_INPUT', 'Send a JSON object.', 'Fix the body and try again.', {}, 400)
  const r = s.safeParse(v)
  if (r.success) return r.data
  const i = r.error.issues[0]
  throw new Oops(
    'BAD_INPUT',
    `${i?.path.join('.') || 'input'}: ${i?.message ?? 'not valid'}`,
    'Fix this field and try again.',
    {},
    400,
  )
}

export const newId = (p: string) => `${p}_${randomBytes(12).toString('base64url')}`
