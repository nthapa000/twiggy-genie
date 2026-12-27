import { z } from 'zod'
import { Oops, parse } from './oops'

// speech through Sarvam. Nothing is stored, and words only fill the text box
const BASE = 'https://api.sarvam.ai'
type Get = typeof fetch

// 3 million characters of base64 is far more than 30 seconds of speech
const CLIP = z.object({ audio: z.string().min(1).max(3_000_000), type: z.string().startsWith('audio/').max(60) })
const LINE = z.object({ text: z.string().trim().min(1).max(1000) })

async function call(path: string, key: string, body: FormData | string, get: Get) {
  if (!key) throw new Oops('NO_VOICE', 'Voice is not set up here.', 'Type instead.', {}, 503)
  const json = typeof body === 'string' ? { 'content-type': 'application/json' } : null
  const r = await get(`${BASE}/${path}`, {
    method: 'POST',
    headers: { 'api-subscription-key': key, ...json },
    body,
    signal: AbortSignal.timeout(20000),
  }).catch(() => null)
  if (r?.ok) return (await r.json()) as { transcript?: string; audios?: string[] }
  // the status is enough to debug. The reply body may echo what was said
  console.error('sarvam', path, r?.status ?? 'no reply')
  throw new Oops('VOICE_FAILED', 'Voice did not work just now.', 'Type instead.', {}, 502)
}

export async function hear(input: unknown, key: string, get: Get = fetch) {
  const c = parse(CLIP, input)
  // Sarvam wants the bare type, without the codec
  const type = c.type.split(';')[0] as string
  const f = new FormData()
  f.set('file', new Blob([Buffer.from(c.audio, 'base64')], { type }), `clip.${type.split('/')[1]}`)
  f.set('model', 'saaras:v4')
  // Roman letters, so Hinglish reads the way people type it
  f.set('mode', 'translit')
  f.set('language_code', 'unknown')
  const text = (await call('speech-to-text', key, f, get)).transcript?.trim()
  if (!text) throw new Oops('NO_WORDS', 'No words were heard.', 'Try again, closer to the mic.', {}, 422)
  return { text: text.slice(0, 500) }
}

export async function say(input: unknown, key: string, get: Get = fetch) {
  const { text } = parse(LINE, input)
  const language_code = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN'
  const body = { text, language_code, model: 'bulbul:v3', speaker: 'shubh', output_audio_codec: 'mp3' }
  const audio = (await call('text-to-speech', key, JSON.stringify(body), get)).audios?.[0]
  if (!audio) throw new Oops('VOICE_FAILED', 'Voice did not work just now.', 'Read the reply instead.', {}, 502)
  return { audio }
}
