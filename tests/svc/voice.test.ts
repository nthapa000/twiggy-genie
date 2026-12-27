import { describe, expect, test, vi } from 'vitest'
import { hear, say } from '@/svc/voice'

const reply = (o: unknown, ok = true) => vi.fn(async () => new Response(JSON.stringify(o), { status: ok ? 200 : 500 }))
const clip = { audio: Buffer.from('sound').toString('base64'), type: 'audio/webm;codecs=opus' }

describe('speech to text', () => {
  test('sends the clip to Sarvam and returns the words', async () => {
    const get = reply({ transcript: ' paneer chahiye ' })
    expect(await hear(clip, 'k', get)).toEqual({ text: 'paneer chahiye' })
    const [url, o] = get.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.sarvam.ai/speech-to-text')
    expect((o.headers as Record<string, string>)['api-subscription-key']).toBe('k')
    const f = o.body as FormData
    expect([f.get('model'), f.get('mode'), f.get('language_code')]).toEqual(['saaras:v4', 'translit', 'unknown'])
    expect((f.get('file') as Blob).type).toBe('audio/webm')
  })
  test('says so plainly when there is no key, no sound or no answer', async () => {
    await expect(hear(clip, '', reply({}))).rejects.toThrow('Voice is not set up')
    await expect(hear({ audio: '', type: 'audio/webm' }, 'k', reply({}))).rejects.toThrow()
    await expect(hear(clip, 'k', reply({}, false))).rejects.toThrow('did not work')
    await expect(hear(clip, 'k', reply({ transcript: '' }))).rejects.toThrow('No words')
  })
  test('a clip too large is not sent on', async () => {
    const get = reply({})
    await expect(hear({ ...clip, audio: 'a'.repeat(3_000_001) }, 'k', get)).rejects.toThrow()
    expect(get).not.toHaveBeenCalled()
  })
})

describe('reading a reply aloud', () => {
  test('uses Hindi for Devanagari and Indian English otherwise', async () => {
    for (const [text, lang] of [
      ['नमस्ते', 'hi-IN'],
      ['Your order is on the way', 'en-IN'],
    ]) {
      const get = reply({ audios: ['QUJD'] })
      expect(await say({ text }, 'k', get)).toEqual({ audio: 'QUJD' })
      const [, o] = get.mock.calls[0] as unknown as [string, RequestInit]
      expect(JSON.parse(o.body as string).language_code).toBe(lang)
    }
  })
  test('a very long reply is refused', async () => {
    await expect(say({ text: 'a'.repeat(1001) }, 'k', reply({}))).rejects.toThrow()
  })
})
