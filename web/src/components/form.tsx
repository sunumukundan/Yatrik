/**
 * Form controls.
 *
 * Kept separate from components/ui.tsx because these are the interactive ones, and
 * the difference matters when reading a screen: a Button that submits a form behaves
 * differently from one that opens a modal.
 */

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { Spinner } from './ui'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
}

export function Button({
  variant = 'secondary',
  loading = false,
  fullWidth = false,
  children,
  className = '',
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  loading?: boolean
  fullWidth?: boolean
}) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={`${VARIANTS[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  )
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  )
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`input ${className}`} {...rest} />
}

export function Select({
  className = '',
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`input ${className}`} {...rest}>
      {children}
    </select>
  )
}

export function Textarea({
  className = '',
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`input min-h-[80px] ${className}`} {...rest} />
}

/**
 * A money input that speaks rupees to the user and paise to the backend.
 *
 * The conversion happens on submit, never on every keystroke — a half-typed "500"
 * would otherwise be re-rendered as "5" under the cursor, which makes typing a large
 * amount genuinely painful.
 */
export function MoneyInput({
  value,
  onChange,
  id,
  placeholder = '0.00',
  disabled,
}: {
  value: string
  onChange: (next: string) => void
  id?: string
  placeholder?: string
  disabled?: boolean
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500">
        ₹
      </span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        className="input tnum pl-7"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

/** A select driven by a plain options array. */
export function OptionSelect({
  value,
  onChange,
  options,
  id,
  placeholder,
  disabled,
}: {
  value: string | undefined
  onChange: (next: string) => void
  options: readonly { value: string; label: string }[]
  id?: string
  placeholder?: string
  disabled?: boolean
}) {
  return (
    <select
      id={id}
      className="input"
      value={value ?? ''}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

/**
 * A radio group rendered as buttons.
 *
 * Used for the handful of places where an operator picks between two or three
 * states (paid by driver or owner, trip status). Buttons are a much better tap
 * target than a select on a phone.
 */
export function ChoiceGroup<T extends string>({
  value,
  onChange,
  options,
  name,
}: {
  value: T
  onChange: (next: T) => void
  options: readonly { value: T; label: string }[]
  name: string
}) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`min-h-11 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              active
                ? 'border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600'
                : 'border-ink-300 bg-white text-ink-700 hover:bg-ink-50'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
