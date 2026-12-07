/**
 * Design tokens for Yatrik mobile app.
 * Extracted to avoid circular dependencies between ui.tsx and form.tsx.
 */

// Color tokens matching the Yatrik style guide
export const Colors = {
  // Brand colors
  brand50: '#eef6ff',
  brand100: '#d9eaff',
  brand200: '#bcdbff',
  brand300: '#8ec4ff',
  brand400: '#59a3ff',
  brand500: '#337dff',
  brand600: '#1b5df5',
  brand700: '#1549e1',
  brand800: '#183cb6',
  brand900: '#19378f',

  // Ink colors (neutral grays)
  ink50: '#f7f8fa',
  ink100: '#eef0f4',
  ink200: '#dde1e9',
  ink300: '#c2c8d4',
  ink400: '#929aab',
  ink500: '#6f7789',
  ink600: '#565d6d',
  ink700: '#464c58',
  ink800: '#3b404a',
  ink900: '#34383f',
  ink950: '#22252b',

  // Semantic colors
  success: '#16a34a',
  successLight: '#e7f6ec',
  warning: '#f5b301',
  warningLight: '#fef3c7',
  danger: '#dc2626',
  dangerLight: '#fdecec',
  info: '#3882f6',
  infoLight: '#eaf2fe',

  // Background
  background: '#f5f7fa',
  surface: '#ffffff',
  border: '#e5e7eb',

  // Shadow
  shadow: '#000000',
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
}

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 16,
  full: 9999,
}

export const Typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 36, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: '600' as const, lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 24 },
  bodyMedium: { fontSize: 15, fontWeight: '500' as const, lineHeight: 24 },
  label: { fontSize: 13, fontWeight: '500' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 18 },
  small: { fontSize: 11, fontWeight: '400' as const, lineHeight: 16 },
  mono: { fontFamily: 'monospace', fontSize: 13 },
}

// Badge tones matching the style guide
export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export const TONE_COLORS: Record<Tone, { bg: string; text: string }> = {
  neutral: { bg: Colors.ink100, text: Colors.ink700 },
  success: { bg: Colors.successLight, text: Colors.success },
  warning: { bg: Colors.warningLight, text: Colors.warning },
  danger: { bg: Colors.dangerLight, text: Colors.danger },
  info: { bg: Colors.infoLight, text: Colors.info },
}

// Status tone maps matching the web implementation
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

export const DOC_STATUS_TONE: Record<string, Tone> = {
  VALID: 'success',
  EXPIRING_SOON: 'warning',
  EXPIRED: 'danger',
  MISSING: 'neutral',
}