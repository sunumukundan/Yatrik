/**
 * Web Profile page - shows user account info including role
 */

import { useAuth } from '../auth/AuthContext'
import {
  Badge,
  LoadingState,
  PageHeader,
  SectionTitle,
  USER_ROLE_TONE,
  ORG_STATUS_TONE,
} from '../components/ui'
import type { UserRole } from '../lib/types'

const USER_ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  FLEET_OWNER: 'Fleet Owner',
  DRIVER: 'Driver',
  ACCOUNTANT: 'Accountant',
}

const USER_ROLE_COLORS: Record<UserRole, { bg: string; color: string }> = {
  SUPER_ADMIN: { bg: 'bg-danger-light', color: 'text-danger' },
  ADMIN: { bg: 'bg-warning-light', color: 'text-warning' },
  FLEET_OWNER: { bg: 'bg-info-light', color: 'text-brand-600' },
  DRIVER: { bg: 'bg-success-light', color: 'text-success' },
  ACCOUNTANT: { bg: 'bg-brand-50', color: 'text-brand-600' },
}

export function ProfilePage() {
  const { session, logout } = useAuth()
  const role = session?.role as UserRole

  if (!session) {
    return (
      <div className="space-y-6">
        <PageHeader title="Profile" description="Please sign in" />
        <div className="card p-6">
          <LoadingState label="Loading…" />
        </div>
      </div>
    )
  }

  const roleTone = USER_ROLE_TONE[role] ?? 'neutral'
  const orgStatusTone = ORG_STATUS_TONE[session.orgStatus as keyof typeof ORG_STATUS_TONE] ?? 'neutral'
  const roleColors = USER_ROLE_COLORS[role] ?? { bg: 'bg-brand-50', color: 'text-brand-600' }

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to sign out?')) {
      await logout()
    }
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <PageHeader
        title="Profile"
        description="Your account information and permissions"
      />

      {/* Account Info Card */}
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className={`rounded-xl p-3 ${roleColors.bg}`}>
            <span className={`text-3xl font-bold ${roleColors.color}`}>
              {role.charAt(0)}
            </span>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-ink-900">
              {USER_ROLE_LABELS[role] || role}
            </h2>
            <Badge tone={roleTone}>{role}</Badge>
          </div>
        </div>

        <div className="border-t border-ink-200 my-4" />

        {/* User Details Grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          <DetailItem
            label="User ID"
            value={session.userId}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
          />
          <DetailItem
            label="Organisation ID"
            value={session.organisationId ? `${session.organisationId.slice(0, 8)}...` : '—'}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
          />
          {session.assignedFleetId && (
            <DetailItem
              label="Assigned Fleet"
              value={`${session.assignedFleetId.slice(0, 8)}...`}
              icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 9V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v5M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2V9a2 2 0 00-2-2zm-6 4h.01M15 11h.01M9 11H8.99" /></svg>}
            />
          )}
          <DetailItem
            label="Organisation Status"
            value={session.orgStatus ? session.orgStatus.charAt(0) + session.orgStatus.slice(1).toLowerCase() : 'Active'}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>}
            badgeTone={orgStatusTone}
          />
          <DetailItem
            label="License Seat"
            value={session.licenseSeatActive ? 'Active' : 'Inactive'}
            icon={
              session.licenseSeatActive ? (
                <svg className="h-5 w-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              ) : (
                <svg className="h-5 w-5 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              )
            }
            badgeTone={session.licenseSeatActive ? 'success' : 'danger'}
          />
        </div>
      </div>

      {/* Permissions Card */}
      <div className="card p-6">
        <SectionTitle children="Access & Permissions" />
        <div className="space-y-3">
          <PermissionRow
            label="Manage vehicles"
            allowed={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(role)}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 9V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v5M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2V9a2 2 0 00-2-2zm-6 4h.01M15 11h.01M9 11H8.99" /></svg>}
          />
          <PermissionRow
            label="Manage drivers"
            allowed={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(role)}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
          />
          <PermissionRow
            label="Access ledger"
            allowed={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'].includes(role)}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
          />
          <PermissionRow
            label="View reports"
            allowed={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'].includes(role)}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>}
          />
          <PermissionRow
            label="Manage users"
            allowed={['SUPER_ADMIN', 'ADMIN'].includes(role)}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
          />
          <PermissionRow
            label="Platform admin"
            allowed={role === 'SUPER_ADMIN'}
            icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
          />
        </div>
      </div>

      {/* Danger Zone Card */}
      <div className="card p-6 border-danger-light">
        <SectionTitle children="Danger Zone" />
        <p className="text-sm text-ink-600 mb-4">
          These actions are irreversible. Please proceed with caution.
        </p>
        <button type="button" onClick={handleLogout} className="btn-danger">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          <span className="ml-2">Sign Out</span>
        </button>
      </div>

      {/* Version Info */}
      <div className="text-center text-sm text-ink-400 py-4">
        <p>Yatrik Fleet v1.0.0</p>
        <p>Build: {new Date().getFullYear()}</p>
      </div>
    </div>
  )
}

function DetailItem({ label, value, icon, badgeTone }: {
  label: string
  value: string
  icon: React.ReactNode
  badgeTone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info'
}) {
  return (
    <div className="flex items-start gap-3 p-3 bg-ink-50 rounded-lg">
      <div className={`flex-shrink-0 w-10 h-10 rounded-lg bg-white flex items-center justify-center text-ink-500 ${icon ? 'text-ink-500' : ''}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-ink-500 uppercase tracking-wider">{label}</p>
        {badgeTone ? (
          <div className="mt-1"><Badge tone={badgeTone}>{value}</Badge></div>
        ) : (
          <p className="mt-1 text-sm font-medium text-ink-900 truncate">{value}</p>
        )}
      </div>
    </div>
  )
}

function PermissionRow({ label, allowed, icon }: {
  label: string
  allowed: boolean
  icon: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-ink-100 last:border-0">
      <div className="flex items-center gap-3">
        <div className={`flex-shrink-0 w-8 h-8 rounded-lg bg-white flex items-center justify-center text-ink-500 ${allowed ? 'text-success' : ''}`}>
          {icon}
        </div>
        <span className="text-sm font-medium text-ink-700">{label}</span>
      </div>
      <Badge tone={allowed ? 'success' : 'danger'}>
        {allowed ? 'Enabled' : 'Disabled'}
      </Badge>
    </div>
  )
}