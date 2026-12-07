/**
 * Utility functions shared across the mobile app.
 */

import { Colors } from '@/components/ui'

/** Formats a date string as DD MMM YYYY. */
export function prettyDate(dateString: string | null | undefined): string {
  if (!dateString) return '—'
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return '—'
  const day = String(d.getDate()).padStart(2, '0')
  const month = d.toLocaleString('en-IN', { month: 'short' })
  const year = d.getFullYear()
  return `${day} ${month} ${year}`
}

/** Formats a date string as DD MMM YYYY, HH:mm. */
export function prettyDateTime(dateString: string | null | undefined): string {
  if (!dateString) return '—'
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return '—'
  return prettyDate(dateString) + ', ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}

/** Formats a number as Indian rupees with commas. */
export function formatMoney(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return '—'
  const rupees = paise / 100
  return '₹' + rupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Formats a number with commas (Indian numbering). */
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return '—'
  return num.toLocaleString('en-IN')
}

/** Returns a short relative time string (e.g., "2h ago", "3d ago"). */
export function relativeTime(dateString: string | null | undefined): string {
  if (!dateString) return '—'
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return '—'
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) return `${diffHour}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  return prettyDate(dateString)
}

/** Truncates text to a maximum length. */
export function truncate(text: string | null | undefined, maxLength: number): string {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength - 1) + '…'
}

/** Generates a unique client reference for idempotency. */
export function generateClientRef(prefix: string = 'mobile'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/** Parses a rupee string (e.g., "1,234.56") to paise (integer). */
export function parseMoneyToPaise(value: string): number {
  const cleaned = value.replace(/[^0-9.]/g, '')
  const parts = cleaned.split('.')
  const rupees = parseInt(parts[0] || '0', 10)
  const paise = parts[1] ? parseInt((parts[1] + '00').slice(0, 2), 10) : 0
  return rupees * 100 + paise
}

/** Formats paise to a rupee string for input display (e.g., 123456 -> "1,234.56"). */
export function formatPaiseForInput(paise: number): string {
  const rupees = paise / 100
  return rupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Validates an Indian phone number format. */
export function validateIndianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '')
  // Indian mobile: 10 digits starting with 6-9, optionally prefixed with 91
  return /^(?:91)?[6-9]\d{9}$/.test(cleaned)
}

/** Formats an Indian phone number for display. */
export function formatIndianPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`
  }
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    return `+91 ${cleaned.slice(2, 7)} ${cleaned.slice(7)}`
  }
  return phone
}

/** Validates an email address. */
export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/** Validates a GST number format (basic). */
export function validateGST(gst: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst.toUpperCase())
}

/** Returns the status color for a given status string. */
export function getStatusColor(status: string): string {
  const statusColors: Record<string, string> = {
    ACTIVE: Colors.success,
    IDLE: Colors.info,
    IN_SERVICE: Colors.warning,
    RETIRED: Colors.ink500,
    PLANNED: Colors.ink500,
    RUNNING: Colors.info,
    COMPLETED: Colors.success,
    CANCELLED: Colors.danger,
    ON_TRIP: Colors.info,
    INACTIVE: Colors.ink500,
    OPEN: Colors.danger,
    IN_PROGRESS: Colors.warning,
    SERVICED: Colors.success,
    PENDING: Colors.warning,
    SENT: Colors.success,
    FAILED: Colors.danger,
    TRIAL: Colors.info,
    GRACE: Colors.warning,
    SUSPENDED: Colors.danger,
  }
  return statusColors[status] ?? Colors.ink500
}

/** Deep clones an object. */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

/** Debounce function. */
export function debounce<T extends (...args: any[]) => any>(fn: T, delay: number): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn(...args), delay)
  }
}

/** Capitalizes the first letter of each word. */
export function titleCase(str: string): string {
  return str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase())
}

/** Converts a string to a URL-friendly slug. */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}