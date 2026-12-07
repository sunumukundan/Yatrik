/**
 * User management screen.
 *
 * Only visible to ADMIN and SUPER_ADMIN roles. Allows inviting team members
 * with FLEET_OWNER, DRIVER, or ACCOUNTANT roles, and managing their accounts.
 */

import { useState } from 'react'
import { Plus, Search, Key, Trash2, Edit2, Eye } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useUsers, useInvalidateUsers } from '../lib/queries'
import { label } from '../lib/labels'
import type { User, UserRole } from '../lib/types'
import { Button, Field, Input, OptionSelect } from '../components/form'
import { Modal } from '../components/ui'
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

const ROLE_OPTIONS: readonly { value: UserRole; label: string; icon: string }[] = [
  { value: 'FLEET_OWNER', label: 'Fleet Owner', icon: 'truck' },
  { value: 'DRIVER', label: 'Driver', icon: 'user-cog' },
  { value: 'ACCOUNTANT', label: 'Accountant', icon: 'calculator' },
]

export function UsersPage() {
  const users = useUsers()
  const invalidate = useInvalidateUsers()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [editing, setEditing] = useState<User | null>(null)
  const [creating, setCreating] = useState(false)
  const [viewing, setViewing] = useState<User | null>(null)
  const [resettingPassword, setResettingPassword] = useState<User | null>(null)

  const userList = Array.isArray(users.data) ? users.data : []

  const filtered = userList.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.includes(q)
    )
  })

  if (users.isLoading) return <LoadingState label="Loading users…" />
  if (users.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Users" />
        <ErrorState message={users.error.message} onRetry={() => users.refetch()} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users"
        description={`${userList.length} team members`}
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Invite user
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden
          />
          <input
            className="input pl-9"
            placeholder="Search by name, email or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search users"
          />
        </div>
        <div className="sm:w-48">
          <OptionSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={[{ value: '', label: 'All roles' }, ...ROLE_OPTIONS]}
            placeholder="All roles"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            title={userList.length ? 'No users match' : 'No users yet'}
            description={
              userList.length
                ? 'Try a different search term or clear the role filter.'
                : 'Invite team members to help manage your fleet.'
            }
            action={
              userList.length ? null : (
                <Button variant="primary" onClick={() => setCreating(true)}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Invite user
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <Table>
            <thead className="bg-ink-50">
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Fleet</Th>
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
                    <Badge tone={USER_ROLE_TONE[u.role] ?? 'neutral'}>
                      {label.userRole(u.role)}
                    </Badge>
                  </Td>
                  <Td>
                    <Badge tone={USER_STATUS_TONE[u.status] ?? 'neutral'}>
                      {label.userStatus(u.status)}
                    </Badge>
                  </Td>
                  <Td className="text-ink-600">
                    {u.assignedFleetId ? (
                      <span className="font-mono text-xs">{u.assignedFleetId.slice(0, 8)}…</span>
                    ) : (
                      <span className="text-ink-400">—</span>
                    )}
                  </Td>
                  <Td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setViewing(u)}
                        className="btn-ghost px-2"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(u)}
                        className="btn-ghost px-2"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setResettingPassword(u)}
                        className="btn-ghost px-2 text-amber-600 hover:text-amber-700"
                        title="Reset password"
                      >
                        <Key className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeactivate(u)}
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

      {creating && (
        <UserForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            invalidate()
          }}
        />
      )}

      {editing && (
        <UserForm
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            invalidate()
          }}
        />
      )}

      {viewing && (
        <UserDetailModal
          user={viewing}
          onClose={() => setViewing(null)}
        />
      )}

      {resettingPassword && (
        <ResetPasswordModal
          user={resettingPassword}
          onClose={() => setResettingPassword(null)}
          onSaved={() => setResettingPassword(null)}
        />
      )}
    </div>
  )
}

function UserForm({
  user,
  onClose,
  onSaved,
}: {
  user?: User
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [role, setRole] = useState<UserRole>(user?.role ?? 'DRIVER')
  const [status, setStatus] = useState(user?.status ?? 'ACTIVE')
  const [assignedFleetId, setAssignedFleetId] = useState(user?.assignedFleetId ?? '')
  const [licenseSeatActive, setLicenseSeatActive] = useState(user?.licenseSeatActive ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isFleetOwner = role === 'FLEET_OWNER'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim()) return setError('Name is required')
    if (!email.trim()) return setError('Email is required')
    if (!phone.trim()) return setError('Phone is required')
    if (!/^\+?[0-9]{10,15}$/.test(phone.trim())) return setError('Enter a 10-15 digit phone number')
    if (isFleetOwner && !assignedFleetId.trim()) return setError('Fleet Owner must be assigned to a fleet')

    setBusy(true)
    try {
      if (user) {
        await api.put(`/users/${user.id}`, {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          status,
          assignedFleetId: isFleetOwner ? assignedFleetId.trim() : null,
          licenseSeatActive,
        })
      } else {
        await api.post('/users', {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          assignedFleetId: isFleetOwner ? assignedFleetId.trim() : null,
        })
      }
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the user.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title={user ? `Edit ${user.name}` : 'Invite a team member'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            {user ? 'Save changes' : 'Invite user'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" htmlFor="userName" required>
          <Input
            id="userName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ramesh Kumar"
            required
          />
        </Field>

        <Field label="Email" htmlFor="userEmail" required>
          <Input
            id="userEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ramesh@example.com"
            required
            disabled={!!user}
          />
          {user && <p className="mt-1 text-xs text-ink-500">Email cannot be changed after creation</p>}
        </Field>

        <Field label="Phone number" htmlFor="userPhone" required>
          <Input
            id="userPhone"
            type="tel"
            inputMode="tel"
            className="input tnum"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            required
          />
        </Field>

        <Field label="Role" htmlFor="userRole" required>
          <OptionSelect
            id="userRole"
            value={role}
            onChange={(v) => setRole(v as UserRole)}
            options={ROLE_OPTIONS}
          />
        </Field>

        {user && (
          <Field label="Status" htmlFor="userStatus">
            <OptionSelect
              id="userStatus"
              value={status}
              onChange={(v) => setStatus(v as 'ACTIVE' | 'DISABLED')}
              options={[
                { value: 'ACTIVE', label: 'Active' },
                { value: 'DISABLED', label: 'Disabled' },
              ]}
            />
          </Field>
        )}

        {isFleetOwner && (
          <Field
            label="Assigned Fleet ID"
            htmlFor="assignedFleetId"
            hint="Required for Fleet Owner role. Enter the fleet UUID."
          >
            <Input
              id="assignedFleetId"
              value={assignedFleetId}
              onChange={(e) => setAssignedFleetId(e.target.value)}
              placeholder="fleet-uuid-from-fleet-service"
            />
          </Field>
        )}

        {!user && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-medium text-amber-900">
              A random password will be generated for the new user.
            </p>
            <p className="mt-1 text-sm text-amber-800">
              Share it securely, or ask them to use the "Forgot Password" flow on first login.
            </p>
          </div>
        )}

        {user && (
          <Field
            label="License seat"
            htmlFor="licenseSeatActive"
            hint="Whether this user counts towards the organisation's license limit"
          >
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="licenseSeatActive"
                type="checkbox"
                checked={licenseSeatActive}
                onChange={(e) => setLicenseSeatActive(e.target.checked)}
                className="checkbox"
              />
              <span className="text-sm text-ink-700">Active</span>
            </label>
          </Field>
        )}

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}

function UserDetailModal({
  user,
  onClose,
}: {
  user: User
  onClose: () => void
}) {
  return (
    <Modal
      open
      title={`User: ${user.name}`}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <dl className="space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-4">
          <dt className="text-ink-500">Name</dt>
          <dd className="font-medium">{user.name}</dd>
          <dt className="text-ink-500">Email</dt>
          <dd className="font-medium tnum">{user.email}</dd>
          <dt className="text-ink-500">Phone</dt>
          <dd className="font-medium tnum">{user.phone}</dd>
          <dt className="text-ink-500">Role</dt>
          <dd>
            <Badge tone={USER_ROLE_TONE[user.role] ?? 'neutral'}>
              {label.userRole(user.role)}
            </Badge>
          </dd>
          <dt className="text-ink-500">Status</dt>
          <dd>
            <Badge tone={USER_STATUS_TONE[user.status] ?? 'neutral'}>
              {label.userStatus(user.status)}
            </Badge>
          </dd>
          <dt className="text-ink-500">License seat</dt>
          <dd className="font-medium">{user.licenseSeatActive ? 'Active' : 'Inactive'}</dd>
          <dt className="text-ink-500">Fleet ID</dt>
          <dd className="font-mono text-xs tnum">{user.assignedFleetId || '—'}</dd>
          <dt className="text-ink-500">User ID</dt>
          <dd className="font-mono text-xs tnum">{user.id}</dd>
        </div>
      </dl>
    </Modal>
  )
}

function ResetPasswordModal({
  user,
  onClose,
  onSaved,
}: {
  user: User
  onClose: () => void
  onSaved: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    setBusy(true)
    try {
      const password = await api.post<string>(`/users/${user.id}/reset-password`)
      setNewPassword(password)
      setShowPassword(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title={`Reset password for ${user.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {!showPassword && (
            <Button variant="primary" onClick={handleSubmit} loading={busy}>
              Generate new password
            </Button>
          )}
          {showPassword && (
            <Button variant="primary" onClick={onSaved}>
              Done
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {!showPassword ? (
          <p className="text-sm text-ink-700">
            This will generate a new random password for <strong>{user.name}</strong>.
            The old password will stop working immediately.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-medium text-emerald-700">
              New password generated successfully!
            </p>
            <div className="rounded-lg border border-ink-200 bg-ink-50 p-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="checkbox"
                />
                <span className="text-sm text-ink-500">Show password</span>
              </label>
              <div className="mt-3 flex items-center gap-2">
                <code
                  className="flex-1 font-mono text-sm bg-white border border-ink-200 rounded px-3 py-2 select-all"
                  style={{ userSelect: 'all' }}
                >
                  {newPassword}
                </code>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(newPassword)}
                  className="btn-secondary"
                  title="Copy to clipboard"
                >
                  Copy
                </button>
              </div>
              <p className="text-xs text-ink-500">
                Share this password securely. It cannot be shown again.
              </p>
            </div>
          </div>
        )}
        {error && <ErrorState message={error} />}
      </div>
    </Modal>
  )
}

async function handleDeactivate(user: User) {
  if (!window.confirm(`Deactivate ${user.name}? They will lose access to the system.`)) {
    return
  }
  try {
    await api.del(`/users/${user.id}`)
    // The list will auto-refresh via invalidation
  } catch (err) {
    alert(err instanceof ApiError ? err.message : 'Could not deactivate user.')
  }
}