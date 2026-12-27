import { describe, expect, test } from 'vitest'
import { read } from '@/core/read'

// everyday phrases that were read as dish names before
describe('everyday Hinglish', () => {
  test('sweet, cheap and quick', () => {
    expect(read('kuch meetha khilao').words).toEqual(['dessert'])
    expect(read('sasta khana batao')).toMatchObject({ words: [], maxPrice: 200 })
    expect(read('jaldi kuch chahiye')).toMatchObject({ words: [], maxEta: 30 })
    expect(read('aadhe ghante mein kuch')).toMatchObject({ words: [], maxEta: 30 })
  })
  test('a stated number wins over sasta and jaldi', () => {
    expect(read('sasta biryani 350 ke andar').maxPrice).toBe(350)
    expect(read('jaldi, 45 minutes').maxEta).toBe(45)
  })
  test('veg, hunger and filler words', () => {
    expect(read('shakahari khana').diet).toBe('veg')
    expect(read('mujhe bhookh lagi hai').words).toEqual([])
    expect(read('thoda teekha paneer').words).toEqual(['paneer'])
  })
  test('no onion, in any spelling', () => {
    for (const s of ['bina pyaaz ke dosa', 'pyaz nahi', 'no onion']) expect(read(s).avoid).toEqual(['onion'])
  })
})
