import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

// seen live: scrollIntoView returns a promise in new Chrome, and React called it on leaving the page
test('no effect hands React a value by accident', () => {
  const files = ['ui', 'app'].flatMap((d) =>
    readdirSync(d, { recursive: true, encoding: 'utf8' }).map((f) => join(d, f)),
  )
  const bad = files.filter((f) => f.endsWith('.tsx') && /Effect\(\(\) => [^{\s]/.test(readFileSync(f, 'utf8')))
  expect(bad).toEqual([])
})
