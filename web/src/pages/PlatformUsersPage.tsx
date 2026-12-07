/**
 * Platform Users page - SUPER_ADMIN only
 * Lists all users across all organisations on the platform
 */

import { useState } from 'react'
import { Search, Eye, Edit2, Key, Trash2 } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useQuery } from '@tanstack/react-query'
import type { User } from '../lib/types'
import { OptionSelect } from '../components/form'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Table,
  Td,
  Th,
  USER_ROLE_TONE,
  USER_STATUS_TONE,
} from '../components/ui'
import { label } from '../lib/labels'

const ROLE_OPTIONS = [
  { value: '', label: 'All roles' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'FLEET_OWNER', label: 'Fleet Owner' },
  { value: 'DRIVER', label: 'Driver' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'DISABLED', label: 'Disabled' },
]

export function PlatformUsersPage() {
  const users = useQuery<User[]>({
    queryKey: ['platform', 'admin', 'users'],
    queryFn: () => api.get<User[]>('/platform/admin/users'),
  })

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  if (users.isLoading) return <LoadingState label="Loading users…" />
  if (users.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="All Platform Users" />
        <ErrorState message={users.error.message} onRetry={() => users.refetch()} />
      </div>
    )
  }

  const userList = Array.isArray(users.data) ? users.data : []

  const filtered = userList.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false
    if (statusFilter && u.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.includes(q) ||
      u.organisationId.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Platform Users"
        description={`${userList.length} users across all organisations`}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input
            className="input pl-9"
            placeholder="Search by name, email, phone or org ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search users"
          />
        </div>
        <div className="sm:w-48">
          <OptionSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_OPTIONS}
            placeholder="All roles"
          />
        </div>
        <div className="sm:w-48">
          <OptionSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
            placeholder="All statuses"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            title={userList.length ? 'No users match' : 'No users yet'}
            description={
              userList.length
                ? 'Try a different search term or clear the filters.'
                : 'Users will appear here as organisations invite team members.'
            }
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <Table>
            <thead className="bg-ink-50">
              <tr>
                <Th>User</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Organisation</Th>
                <Th>License Seat</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-ink-50">
                  <Td className="font-medium">{u.name}</Td>
                  <Td className="text-ink-600">{u.email}</Td>
                  <Td className="tnum text-ink-600">{u.phone}</Td>
                  <Td>
                    <Badge tone={USER_ROLE_TONE[u.role as keyof typeof USER_ROLE_TONE] ?? 'neutral'}>
                      {label.userRole(u.role)}
                    </Badge>
                  </Td>
                  <Td>
                    <Badge tone={USER_STATUS_TONE[u.status as keyof typeof USER_STATUS_TONE] ?? 'neutral'}>
                      {label.userStatus(u.status)}
                    </Badge>
                  </Td>
                  <Td className="tnum text-ink-600 text-xs">{u.organisationId.slice(0, 8)}…</Td>
                  <Td className="text-ink-600">
                    {u.licenseSeatActive ? (
                      <Badge tone="success">Active</Badge>
                    ) : (
                      <Badge tone="neutral">Inactive</Badge>
                    )}
                  </Td>
                  <Td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => viewUser(u)}
                        className="btn-ghost px-2"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => editUser(u)}
                        className="btn-ghost px-2"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => resetPassword(u)}
                        className="btn-ghost px-2 text-amber-600 hover:text-amber-700"
                        title="Reset password"
                      >
                        <Key className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => deactivateUser(u)}
                        className="btn-ghost px-2 text-red-600 hover:text-red-700"
                        title="Deactivate"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  )
}

function viewUser(user: User) {
  alert(`View user: ${user.name} (${user.email})`)
}

function editUser(user: User) {
  alert(`Edit user: ${user.name} (${user.email})`)
}

async function resetPassword(user: User) {
  if (!window.confirm(`Reset password for ${user.name}? A new random password will be generated.`)) {
    return
  }
  try {
    const password = await api.post<string>(`/users/${user.id}/reset-password`)
    alert(`New password for ${user.name}: ${password}\n\nShare this securely.`)
  } catch (err) {
    alert(err instanceof ApiError ? err.message : 'Could not reset password.')
  }
}

async function deactivateUser(user: User) {
  if (!window.confirm(`Deactivate ${user.name}? They will lose access to the system.`)) {
    return
  }
  try {
    await api.del(`/users/${user.id}`)
    alert(`${user.name} has been deactivated.`)
  } catch (err) {
    alert(err instanceof ApiError ? err.message : 'Could not deactivate user.')
  }
}