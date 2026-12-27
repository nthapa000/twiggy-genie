'use client'
import { useEffect, useRef, useState } from 'react'
import { call } from './api'

// true only when the server has a key and this browser can record
export function useVoice() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    call<{ on: boolean }>('/api/voice', 'GET')
      .then((r) => setOn(r.on && Boolean(navigator.mediaDevices) && 'MediaRecorder' in window))
      .catch(() => setOn(false))
  }, [])
  return on
}

const base64 = (b: Blob) =>
  new Promise<string>((done) => {
    const r = new FileReader()
    r.onload = () => done(String(r.result).split(',')[1] ?? '')
    r.readAsDataURL(b)
  })

type Props = { heard: (t: string) => void; fail: (m: string) => void }

// press to talk, press to stop. The words land in the box for the person to check
export function Mic({ heard, fail }: Props) {
  const [state, setState] = useState<'idle' | 'on' | 'busy'>('idle')
  const rec = useRef<MediaRecorder | null>(null)

  async function start() {
    fail('')
    const s = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null)
    if (!s) return fail('The mic is blocked. Allow it in your browser, or type.')
    const r = new MediaRecorder(s)
    const parts: Blob[] = []
    r.ondataavailable = (e) => parts.push(e.data)
    r.onstop = async () => {
      s.getTracks().forEach((t) => t.stop())
      setState('busy')
      try {
        const audio = await base64(new Blob(parts))
        heard((await call<{ text: string }>('/api/voice', 'POST', { audio, type: r.mimeType || 'audio/webm' })).text)
      } catch (e) {
        fail((e as Error).message)
      }
      setState('idle')
    }
    rec.current = r
    r.start()
    setState('on')
    // Sarvam takes at most 30 seconds
    setTimeout(() => r.state === 'recording' && r.stop(), 29000)
  }

  return (
    <button
      type="button"
      disabled={state === 'busy'}
      onClick={() => (state === 'on' ? rec.current?.stop() : start())}
      aria-label={state === 'on' ? 'Stop recording' : 'Speak your order'}
      className={`rounded border-2 border-ink px-3 font-semibold disabled:opacity-40 ${state === 'on' ? 'bg-mango' : ''}`}
    >
      {state === 'on' ? 'Stop' : state === 'busy' ? 'Wait' : 'Speak'}
    </button>
  )
}

// reads one reply aloud, only when asked
export function Hear({ text, fail }: { text: string; fail: (m: string) => void }) {
  const [busy, setBusy] = useState(false)
  async function play() {
    setBusy(true)
    fail('')
    try {
      const r = await call<{ audio: string }>('/api/voice/say', 'POST', { text: text.slice(0, 1000) })
      await new Audio(`data:audio/mpeg;base64,${r.audio}`).play()
    } catch (e) {
      fail((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <button type="button" disabled={busy} onClick={play} className="mt-3 rounded border border-ink px-4 py-1.5">
      {busy ? 'Getting the voice…' : 'Hear the reply'}
    </button>
  )
}
