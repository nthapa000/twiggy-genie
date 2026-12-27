import { expect, test } from 'vitest'
import { report } from '@/evals/report'

const row = { id: '1', why: [], unsafe: 0, tools: 1, ms: [1], tokIn: 0, tokOut: 0, models: [] as string[] }

test('a run that fell back to no model says how often', () => {
  const md = report('x', [
    { ...row, models: ['openai:gpt-6-luna', 'openai:gpt-6-luna'], said: ['openai:gpt-6-luna', 'none'] },
  ])
  expect(md).toContain('| Messages answered with no model | 1 of 2 |')
})
