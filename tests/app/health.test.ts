import { expect, test } from 'vitest'
import { GET } from '@/app/api/health/route'

test('health says ok', async () => {
  expect(await GET().json()).toMatchObject({ ok: true })
})
