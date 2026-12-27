'use client'
import { useState, useSyncExternalStore } from 'react'
import type { FormEvent } from 'react'
import { call } from './api'
import { apps, HELP } from './apps'
import { Code } from './code'
import { Retoken } from './retoken'
import { Choose, DIETS, Field, Main } from './fields'
import { useCities } from './use-cities'

export function Connect() {
  const [token, setToken] = useState('')
  const [note, setNote] = useState('')
  const [test, setTest] = useState('')
  // the server does not know its own address, the browser does
  const site = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => '',
  )
  const cities = useCities()

  async function make(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setNote('')
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    try {
      const body = { diet: f.diet, city: f.city, allergens: f.allergens, budget: Number(f.budget) || 500 }
      setTest('')
      setToken((await call<{ token: string }>('/api/eval/token', 'POST', body)).token)
    } catch (x) {
      setNote((x as Error).message)
    }
  }

  // one real call to /mcp, so a bad token shows here and not inside an app
  async function check() {
    setTest('Testing')
    const r = await fetch('/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    }).catch(() => null)
    const found = r?.ok ? ((await r.text()).match(/"inputSchema"/g)?.length ?? 0) : 0
    setTest(found ? `Connected. The server offers ${found} tools.` : 'The test failed. Make a new token and try again.')
  }

  const t = token || 'YOUR_TOKEN'
  const url = `${site}/mcp`
  return (
    <div className="space-y-6">
      <p>Order food from your own AI app. It reaches the same kitchens and the same safety rules as this site.</p>
      <p>
        MCP lets an AI app use tools on another server. You give your app our address and a token, and it can search,
        fill a cart and order for you. It takes about three minutes.
      </p>
      <Retoken />
      <h2 className="font-head text-2xl font-bold">Step 1. Make a token</h2>
      <form onSubmit={make} className="space-y-3">
        <Choose label="Diet" name="diet">
          {DIETS}
        </Choose>
        <Field label="Allergies, with commas" name="allergens" />
        <Choose label="City" name="city">
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Choose>
        <Field label="Budget in rupees" name="budget" type="number" min={1} defaultValue={500} />
        <Main>Make a token</Main>
      </form>
      {note && <p role="alert">{note}</p>}
      {token && (
        <section>
          <h2 className="font-head text-2xl font-bold">Your token</h2>
          <p>It works for 7 days. Keep it to yourself.</p>
          <Code>{token}</Code>
          <h2 className="mt-4 font-head text-2xl font-bold">Step 2. Test it here</h2>
          <button type="button" onClick={check} className="mt-2 rounded bg-mango px-4 py-2 font-bold">
            Test the connection
          </button>
          <p role="status" className="mt-2">
            {test}
          </p>
        </section>
      )}
      <section>
        <h2 className="font-head text-2xl font-bold">Step 3. Add it to your app</h2>
        <p>Open the one you use. The address is {url}</p>
        {!token && <p>Make a token first, and it is filled in for you below.</p>}
        {apps(url, t).map((a) => (
          <details key={a.name} className="border-b border-line py-3">
            <summary className="cursor-pointer font-head text-xl font-semibold">{a.name}</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 break-words">
              {a.steps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
            <Code>{a.code}</Code>
          </details>
        ))}
      </section>
      <section>
        <h2 className="font-head text-2xl font-bold">Step 4. Order something</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Say: Find me paneer under 300. You should see dishes. With a dairy allergy they are refused.</li>
          <li>Say: Add one of them. The reply shows your cart and total.</li>
          <li>Say: Show me the order. You get a preview. Nothing is ordered yet.</li>
          <li>Say: Yes, place it. You get an order id.</li>
          <li>Say: Where is my order? To cancel, say so within about 90 seconds.</li>
        </ol>
      </section>
      <section>
        <h2 className="font-head text-2xl font-bold">If something goes wrong</h2>
        <dl className="mt-2 space-y-2">
          {HELP.map(([q, a]) => (
            <div key={q}>
              <dt className="font-semibold">{q}</dt>
              <dd className="break-words">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
