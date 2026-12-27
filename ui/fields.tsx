import type { InputHTMLAttributes, ReactNode } from 'react'

const box = 'mt-1 block w-full rounded border border-line bg-white px-3 py-2'

export const Field = ({ label, ...p }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
  <label className="block">
    {label}
    <input className={box} {...p} />
  </label>
)

export const Choose = ({
  label,
  name,
  value,
  children,
}: {
  label: string
  name: string
  value?: string
  children: ReactNode
}) => (
  <label className="block">
    {label}
    <select key={value} name={name} defaultValue={value} className={box}>
      {children}
    </select>
  </label>
)

export const DIETS = (
  <>
    <option value="nonveg">I eat everything</option>
    <option value="eggetarian">Vegetarian and egg</option>
    <option value="veg">Vegetarian</option>
    <option value="jain">Jain</option>
  </>
)

export const Main = ({ children, busy }: { children: ReactNode; busy?: boolean }) => (
  <button
    type="submit"
    disabled={busy}
    className="w-full rounded bg-mango py-3 font-head text-xl font-bold disabled:opacity-40"
  >
    {children}
  </button>
)
