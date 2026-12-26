import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'

type Base = { label: string; value: string; onValue: (value: string) => void; hint?: ReactNode; className?: string }

export function Field({ label, value, onValue, hint, className = '', ...rest }: Base & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      <input autoComplete="off" {...rest} value={value} onChange={(e) => onValue(e.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Area({ label, value, onValue, hint, className = '', ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      <textarea rows={2} {...rest} value={value} onChange={(e) => onValue(e.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Problems({ title, list }: { title: string; list: string[] }) {
  if (!list.length) return null
  return (
    <div className="problems" role="alert">
      <strong>{title}</strong>
      <ul>{list.map((p, i) => <li key={i}>{p}</li>)}</ul>
    </div>
  )
}
