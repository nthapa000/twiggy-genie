'use client'
import { useEffect, useRef, useState } from 'react'
import { call } from './api'
import { Meter } from './meter'

const draw = 'size-6 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]'

// the usual mic, or a square while recording
function Icon({ on }: { on: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={draw}>
      {on ? (
        <rect x="7" y="7" width="10" height="10" rx="1" className="fill-current" />
      ) : (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
        </>
      )}
    </svg>
  )
}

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
  const [live, setLive] = useState<MediaStream | null>(null)

  async function start() {
    fail('')
    const s = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null)
    if (!s) return fail('The mic is blocked. Allow it in your browser, or type.')
    const r = new MediaRecorder(s)
    const parts: Blob[] = []
    r.ondataavailable = (e) => parts.push(e.data)
    r.onstop = async () => {
      s.getTracks().forEach((t) => t.stop())
      setLive(null)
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
    // a new recording replaces the old words, so clear them now
    heard('')
    r.start()
    setLive(s)
    setState('on')
    // Sarvam takes at most 30 seconds
    setTimeout(() => r.state === 'recording' && r.stop(), 29000)
  }

  return (
    <>
      {live && <Meter stream={live} quiet={() => rec.current?.state === 'recording' && rec.current.stop()} />}
      <button
        type="button"
        disabled={state === 'busy'}
        onClick={() => (state === 'on' ? rec.current?.stop() : start())}
        aria-label={state === 'on' ? 'Stop recording' : 'Speak your order'}
        title={state === 'on' ? 'Stop recording' : 'Speak your order'}
        className={`grid size-11 shrink-0 place-items-center self-center rounded-full border-2 border-ink disabled:opacity-40 ${state === 'on' ? 'bg-mango' : ''}`}
      >
        {state === 'busy' ? <span className="text-xs font-semibold">Wait</span> : <Icon on={state === 'on'} />}
      </button>
    </>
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
