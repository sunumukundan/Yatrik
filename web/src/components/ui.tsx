/**
 * Small presentational pieces shared across the screens.
 *
 * They exist because the same badge / table / empty state appears on a dozen
 * screens, and the point of having them in one place is that they stay consistent
 * and legible on a phone.
 */

import type { ReactNode } from 'react'
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react'

// ---------------------------------------------------------------- status badges

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

const TONES: Record<Tone, string> = {
  neutral: 'bg-ink-100 text-ink-700',
  success: 'bg-emerald-100 text-emerald-800',
  warning: 'bg-amber-100 text-amber-900',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-brand-100 text-brand-800',
}

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: Tone
  children: ReactNode
}) {
  return <span className={`badge ${TONES[tone]}`}>{children}</span>
}

/** Maps a vehicle status to its badge tone. */
export const VEHICLE_STATUS_TONE: Record<string, Tone> = {
  ACTIVE: 'success',
  IDLE: 'info',
  IN_SERVICE: 'warning',
  RETIRED: 'neutral',
}

export const TRIP_STATUS_TONE: Record<string, Tone> = {
  PLANNED: 'neutral',
  RUNNING: 'info',
  COMPLETED: 'success',
  CANCELLED: 'danger',
}

export const DRIVER_STATUS_TONE: Record<string, Tone> = {
  ACTIVE: 'success',
  ON_TRIP: 'info',
  INACTIVE: 'neutral',
}

export const WORK_ORDER_STATUS_TONE: Record<string, Tone> = {
  OPEN: 'danger',
  IN_PROGRESS: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'neutral',
}

export const SCHEDULE_STATUS_TONE: Record<string, Tone> = {
  PENDING: 'neutral',
  DUE: 'warning',
  SERVICED: 'success',
}

export const REMINDER_STATUS_TONE: Record<string, Tone> = {
  PENDING: 'warning',
  SENT: 'success',
  FAILED: 'danger',
}

export const USER_ROLE_TONE: Record<string, Tone> = {
  SUPER_ADMIN: 'danger',
  ADMIN: 'warning',
  FLEET_OWNER: 'info',
  DRIVER: 'neutral',
  ACCOUNTANT: 'success',
}

export const USER_STATUS_TONE: Record<string, Tone> = {
  ACTIVE: 'success',
  INVITED: 'warning',
  DISABLED: 'neutral',
}

export const ORG_STATUS_TONE: Record<string, Tone> = {
  ACTIVE: 'success',
  TRIAL: 'info',
  GRACE: 'warning',
  SUSPENDED: 'danger',
  CANCELLED: 'neutral',
}

// ---------------------------------------------------------------- states

export function Spinner({ className = '' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden />
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-ink-500">
      <Spinner className="h-5 w-5" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 px-6 text-center">
      <div className="rounded-full bg-ink-100 p-3">
        <Inbox className="h-6 w-6 text-ink-400" aria-hidden />
      </div>
      <div>
        <p className="font-medium text-ink-800">{title}</p>
        {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/**
 * The error panel. The backend's message is shown verbatim when there is one — it is
 * written for the operator ("Duplicate or conflicting record (possibly already
 * submitted)"), and paraphrasing it would only lose information.
 */
export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden />
        <p className="text-sm text-red-900">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary shrink-0">
          <RefreshCw className="h-4 w-4" aria-hidden />
          Try again
        </button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- layout

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold text-ink-900">{children}</h2>
      {action}
    </div>
  )
}

/** A labelled statistic tile — the dashboard's basic unit. */
export function StatTile({
  label: text,
  value,
  sub,
  tone = 'neutral',
  icon,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  tone?: Tone
  icon?: ReactNode
}) {
  const accent: Record<Tone, string> = {
    neutral: 'text-ink-900',
    success: 'text-emerald-700',
    warning: 'text-amber-700',
    danger: 'text-red-700',
    info: 'text-brand-700',
  }
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-ink-500">{text}</p>
        {icon && <span className="text-ink-400">{icon}</span>}
      </div>
      <p className={`mt-1.5 text-2xl font-semibold tracking-tight tnum ${accent[tone]}`}>
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-ink-500">{sub}</p>}
    </div>
  )
}

// ---------------------------------------------------------------- table

/**
 * A scrollable table. On a phone the columns are wider than the screen, so the
 * wrapper scrolls sideways rather than squashing everything into unreadable slivers.
 */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-full border-collapse">{children}</table>
    </div>
  )
}

export function Th({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <th scope="col" className={`th whitespace-nowrap ${className}`}>
      {children}
    </th>
  )
}

export function Td({
  children,
  className = '',
  numeric = false,
  colSpan,
}: {
  children?: ReactNode
  className?: string
  numeric?: boolean
  colSpan?: number
}) {
  return (
    <td
      colSpan={colSpan}
      className={`td whitespace-nowrap ${numeric ? 'text-right tnum' : ''} ${className}`}
    >
      {children}
    </td>
  )
}

/** A right-aligned money cell. */
export function MoneyCell({ children }: { children: ReactNode }) {
  return <Td numeric>{children}</Td>
}

/** A modal sheet. Centred on a desktop, a bottom sheet on a phone. */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-ink-950/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-ink-200 px-5 py-4">
          <h2 className="text-base font-semibold text-ink-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost -mr-2 px-2"
            aria-label="Close"
          >
            <span aria-hidden className="text-xl leading-none">
              ×
            </span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-ink-200 bg-ink-50 px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
