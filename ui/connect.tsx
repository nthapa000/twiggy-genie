'use client'
import { useState, useSyncExternalStore } from 'react'
import type { FormEvent } from 'react'
import { call } from './api'
import { Choose, DIETS, Field, Main } from './fields'
import { useCities } from './use-cities'

const Code = ({ children }: { children: string }) => (
  <pre tabIndex={0} className="mt-2 overflow-x-auto rounded bg-ink p-4 text-sm text-page">
    {children}
  </pre>
)

export function Connect() {
  const [token, setToken] = useState('')
  const [note, setNote] = useState('')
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
      setToken((await call<{ token: string }>('/api/eval/token', 'POST', body)).token)
    } catch (x) {
      setNote((x as Error).message)
    }
  }

  const t = token || 'YOUR_TOKEN'
  const url = `${site}/mcp`
  const cursor = JSON.stringify({ mcpServers: { genie: { url, headers: { Authorization: `Bearer ${t}` } } } }, null, 2)
  const claude = JSON.stringify(
    {
      mcpServers: {
        genie: { command: 'npx', args: ['-y', 'mcp-remote', url, '--header', `Authorization: Bearer ${t}`] },
      },
    },
    null,
    2,
  )
  return (
    <div className="space-y-6">
      <p>Order food from your own AI app. It reaches the same kitchens and the same safety rules as this site.</p>
      <section>
        <h2 className="font-head text-2xl font-bold">How to use it</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Fill in the form below and press Make a token.</li>
          <li>Copy the block for your app, further down. Your token is already in it.</li>
          <li>Paste it in the file named above the block, save, and restart the app.</li>
          <li>Check that eight tools appear, then ask for food.</li>
        </ol>
      </section>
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
        </section>
      )}
      <section>
        <h2 className="font-head text-2xl font-bold">Cursor</h2>
        <p>Put this in mcp.json.</p>
        <Code>{cursor}</Code>
      </section>
      <section>
        <h2 className="font-head text-2xl font-bold">Claude Desktop</h2>
        <p>Put this in claude_desktop_config.json. It needs Node on your computer.</p>
        <Code>{claude}</Code>
      </section>
      <section>
        <h2 className="font-head text-2xl font-bold">Try saying</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Find me paneer under 300 and add one.</li>
          <li>Show me the order before you place it.</li>
          <li>Yes, place it. Then tell me where it is.</li>
          <li>Cancel my order.</li>
        </ul>
        <p className="mt-2">
          It cannot order anything you are allergic to, and it must show you a preview before it places an order.
        </p>
      </section>
      <section>
        <h2 className="font-head text-2xl font-bold">MCP Inspector</h2>
        <Code>{`npx @modelcontextprotocol/inspector\n\nTransport: Streamable HTTP\nURL: ${url}\nHeader: Authorization: Bearer ${t}`}</Code>
      </section>
    </div>
  )
}
