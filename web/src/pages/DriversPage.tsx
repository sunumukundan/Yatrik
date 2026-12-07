/**
 * The drivers screen.
 *
 * A driver's licence expiry is the thing that gets a truck pulled off the road, so
 * the list flags licences that are close to or past their expiry date. The backend
 * has no "licence expiring" query for drivers — only for documents — so the flag
 * here is computed from the licence date on the driver record itself.
 */

import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useDrivers, useInvalidateFleet } from '../lib/queries'
import { label } from '../lib/labels'
import type { Driver, DriverStatus } from '../lib/types'
import { Button, Field, Input, OptionSelect } from '../components/form'
import {
  Badge,
  DRIVER_STATUS_TONE,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Table,
  Td,
  Th,
} from '../components/ui'

const STATUS_OPTIONS: readonly { value: DriverStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Available' },
  { value: 'ON_TRIP', label: 'On a trip' },
  { value: 'INACTIVE', label: 'Inactive' },
]

export function DriversPage() {
  const drivers = useDrivers()
  const invalidate = useInvalidateFleet()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editing, setEditing] = useState<Driver | null>(null)
  const [creating, setCreating] = useState(false)

  const filtered = useMemo(() => {
    const list = drivers.data ?? []
    const q = search.trim().toLowerCase()
    return list.filter((d) => {
      if (statusFilter && d.status !== statusFilter) return false
      if (!q) return true
      return (
        d.name.toLowerCase().includes(q) ||
        d.phone.includes(q) ||
        (d.licenceNo ?? '').toLowerCase().includes(q)
      )
    })
  }, [drivers.data, search, statusFilter])

  if (drivers.isLoading) return <LoadingState label="Loading drivers…" />
  if (drivers.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Drivers" />
        <ErrorState message={drivers.error.message} onRetry={() => drivers.refetch()} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Drivers"
        description={`${drivers.data?.length ?? 0} on the roster`}
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add driver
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
            placeholder="Search by name, phone or licence number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search drivers"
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
            title={drivers.data?.length ? 'No drivers match' : 'No drivers yet'}
            description={
              drivers.data?.length
                ? 'Try a different search term or clear the status filter.'
                : 'Add the drivers who work your trucks. A driver needs an active status to be assigned to a trip.'
            }
            action={
              drivers.data?.length ? null : (
                <Button variant="primary" onClick={() => setCreating(true)}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Add driver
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
                <Th>Phone</Th>
                <Th>Licence</Th>
                <Th>Expires</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((d) => {
                const expiry = licenceState(d.licenceExpiry)
                return (
                  <tr key={d.id} className="hover:bg-ink-50">
                    <Td className="font-medium">{d.name}</Td>
                    <Td className="tnum text-ink-600">{d.phone}</Td>
                    <Td className="text-ink-600">{d.licenceNo || '—'}</Td>
                    <Td>
                      <span
                        className={`tnum ${
                          expiry.tone === 'danger'
                            ? 'font-semibold text-red-700'
                            : expiry.tone === 'warning'
                              ? 'font-medium text-amber-700'
                              : 'text-ink-600'
                        }`}
                      >
                        {d.licenceExpiry ?? '—'}
                      </span>
                      {expiry.note && (
                        <span className="ml-2 text-xs text-ink-500">{expiry.note}</span>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={DRIVER_STATUS_TONE[d.status] ?? 'neutral'}>
                        {label.driverStatus(d.status)}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      <button
                        type="button"
                        onClick={() => setEditing(d)}
                        className="btn-ghost px-2"
                      >
                        Edit
                        <span className="sr-only"> {d.name}</span>
                      </button>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </div>
      )}

      {creating && (
        <DriverForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            invalidate()
          }}
        />
      )}

      {editing && (
        <DriverForm
          driver={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            invalidate(undefined, editing.id)
          }}
        />
      )}
    </div>
  )
}

/**
 * How urgent a licence expiry is.
 *
 * 30 days is the same window the backend uses for "expiring soon" on documents, so
 * the dashboard and this list agree on what counts as soon.
 */
function licenceState(expiry: string | null | undefined): {
  tone: 'danger' | 'warning' | 'neutral'
  note: string
} {
  if (!expiry) return { tone: 'neutral', note: '' }

  const days = daysUntil(expiry)
  if (days === null) return { tone: 'neutral', note: '' }
  if (days < 0) return { tone: 'danger', note: 'expired' }
  if (days === 0) return { tone: 'danger', note: 'expires today' }
  if (days <= 30) return { tone: 'warning', note: `${days}d left` }
  return { tone: 'neutral', note: '' }
}

function daysUntil(iso: string): number | null {
  const target = new Date(iso)
  if (Number.isNaN(target.getTime())) return null
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86_400_000)
}

function DriverForm({
  driver,
  onClose,
  onSaved,
}: {
  driver?: Driver
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(driver?.name ?? '')
  const [phone, setPhone] = useState(driver?.phone ?? '')
  const [licenceNo, setLicenceNo] = useState(driver?.licenceNo ?? '')
  const [licenceExpiry, setLicenceExpiry] = useState(driver?.licenceExpiry ?? '')
  const [status, setStatus] = useState<DriverStatus>(driver?.status ?? 'ACTIVE')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('The driver\'s name is required.')
      return
    }
    if (!/^\+?[0-9]{10,15}$/.test(phone.trim())) {
      setError('Enter a 10-15 digit phone number.')
      return
    }

    // Validate date format if provided (YYYY-MM-DD)
    if (licenceExpiry && !/^\d{4}-\d{2}-\d{2}$/.test(licenceExpiry)) {
      return setError('Invalid licence expiry date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      if (driver) {
        await api.put(`/drivers/${driver.id}`, {
          name: name.trim(),
          phone: phone.trim(),
          licenceNo: licenceNo.trim() || null,
          licenceExpiry: licenceExpiry || null,
          status,
        })
      } else {
        await api.post('/drivers', {
          name: name.trim(),
          phone: phone.trim(),
          licenceNo: licenceNo.trim() || null,
          licenceExpiry: licenceExpiry || null,
        })
      }
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the driver.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title={driver ? `Edit ${driver.name}` : 'Add a driver'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            {driver ? 'Save changes' : 'Add driver'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" htmlFor="name" required>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ramesh Kumar"
            required
          />
        </Field>

        <Field label="Phone number" htmlFor="driverPhone" required>
          <Input
            id="driverPhone"
            type="tel"
            inputMode="tel"
            className="input tnum"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            required
          />
        </Field>

        <Field label="Licence number" htmlFor="licenceNo">
          <Input
            id="licenceNo"
            value={licenceNo}
            onChange={(e) => setLicenceNo(e.target.value)}
            placeholder="MH1420199900123"
          />
        </Field>

        <Field
          label="Licence expiry"
          htmlFor="licenceExpiry"
          hint="An expired licence gets a truck stopped. The dashboard flags licences within 30 days."
        >
          <Input
            id="licenceExpiry"
            type="date"
            value={licenceExpiry}
            onChange={(e) => setLicenceExpiry(e.target.value)}
          />
        </Field>

        {driver && (
          <Field label="Status" htmlFor="driverStatus">
            <OptionSelect
              id="driverStatus"
              value={status}
              onChange={(v) => setStatus(v as DriverStatus)}
              options={STATUS_OPTIONS}
            />
          </Field>
        )}

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}
