/**
 * The trips list.
 *
 * A trip is the spine of the whole platform: it carries the freight, the expenses,
 * the driver advance and, when it is closed, the receivable in the customer's
 * ledger. So this list leans on the money columns rather than on the status.
 */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { api, ApiError, today } from '../lib/api'
import { useDrivers, useInvalidateTrip, useParties, useTrips, useVehicles } from '../lib/queries'
import { label } from '../lib/labels'
import { formatMoney, rupeesToPaise } from '../lib/money'
import type { TripStatus } from '../lib/types'
import { Button, Field, Input, MoneyInput, OptionSelect } from '../components/form'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Table,
  Td,
  Th,
  TRIP_STATUS_TONE,
} from '../components/ui'

const STATUS_OPTIONS: readonly { value: TripStatus; label: string }[] = [
  { value: 'PLANNED', label: 'Planned' },
  { value: 'RUNNING', label: 'Running' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export function TripsPage() {
  const trips = useTrips()
  const vehicles = useVehicles()
  const drivers = useDrivers()
  const parties = useParties()
  const invalidate = useInvalidateTrip()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [creating, setCreating] = useState(false)

  const regOf = (id: string) => vehicles.data?.find((v) => v.id === id)?.regNo ?? '—'
  const nameOf = (id: string) => drivers.data?.find((d) => d.id === id)?.name ?? '—'
  const partyOf = (id: string | null) =>
    id ? parties.data?.find((p) => p.id === id)?.name ?? '—' : '—'

  const filtered = useMemo(() => {
    const list = trips.data ?? []
    const q = search.trim().toLowerCase()
    return list.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false
      if (!q) return true
      return (
        t.origin.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        regOf(t.vehicleId).toLowerCase().includes(q) ||
        nameOf(t.driverId).toLowerCase().includes(q)
      )
    })
  }, [trips.data, search, statusFilter, vehicles.data, drivers.data])

  if (trips.isLoading) return <LoadingState label="Loading trips…" />
  if (trips.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Trips" />
        <ErrorState message={trips.error.message} onRetry={() => trips.refetch()} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trips"
        description={`${trips.data?.length ?? 0} recorded`}
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add trip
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
            placeholder="Search by route, vehicle or driver"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search trips"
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
            title={trips.data?.length ? 'No trips match' : 'No trips yet'}
            description={
              trips.data?.length
                ? 'Try a different search term or clear the status filter.'
                : 'Record a trip to start tracking freight, expenses and profit.'
            }
            action={
              trips.data?.length ? null : (
                <Button variant="primary" onClick={() => setCreating(true)}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Add trip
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
                <Th>Route</Th>
                <Th>Vehicle</Th>
                <Th>Driver</Th>
                <Th>Customer</Th>
                <Th>Status</Th>
                <Th className="text-right">Freight</Th>
                <Th className="text-right">Advance</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-ink-50">
                  <Td>
                    <Link
                      to={`/trips/${t.id}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      {t.origin} → {t.destination}
                    </Link>
                    <p className="text-xs text-ink-500">
                      {t.startDate ?? '—'}
                      {t.distanceKm != null ? ` · ${t.distanceKm} km` : ''}
                    </p>
                  </Td>
                  <Td>{regOf(t.vehicleId)}</Td>
                  <Td className="text-ink-600">{nameOf(t.driverId)}</Td>
                  <Td className="max-w-[10rem] truncate text-ink-600">
                    {partyOf(t.partyId)}
                  </Td>
                  <Td>
                    <Badge tone={TRIP_STATUS_TONE[t.status] ?? 'neutral'}>
                      {label.tripStatus(t.status)}
                    </Badge>
                  </Td>
                  <Td numeric className="font-medium">
                    {formatMoney(t.freightAmount)}
                  </Td>
                  <Td numeric className="text-ink-600">
                    {t.customerAdvance ? formatMoney(t.customerAdvance) : '—'}
                  </Td>
                  <Td className="text-right">
                    <Link to={`/trips/${t.id}`} className="btn-ghost px-2">
                      Open
                      <span className="sr-only"> trip {t.origin} to {t.destination}</span>
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      {creating && (
        <TripForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            invalidate()
          }}
        />
      )}
    </div>
  )
}

/**
 * Creates a trip.
 *
 * The form follows the backend's rules rather than inventing its own:
 *  - a customer advance needs a customer, otherwise the backend rejects it
 *  - the advances are separate fields (customer vs driver), because that split is
 *    what the ledger needs
 *  - amounts are entered in rupees and sent as paise
 */
function TripForm({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: () => void
}) {
  const vehicles = useVehicles()
  const drivers = useDrivers()
  const parties = useParties()

  const [vehicleId, setVehicleId] = useState('')
  const [driverId, setDriverId] = useState('')
  const [partyId, setPartyId] = useState('')
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [startDate, setStartDate] = useState(today())
  const [distanceKm, setDistanceKm] = useState('')
  const [freight, setFreight] = useState('')
  const [customerAdvance, setCustomerAdvance] = useState('')
  const [driverAdvance, setDriverAdvance] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const vehicleOptions = (vehicles.data ?? []).map((v) => ({
    value: v.id,
    label: `${v.regNo}${v.makeModel ? ` · ${v.makeModel}` : ''}`,
  }))
  const driverOptions = (drivers.data ?? []).map((d) => ({
    value: d.id,
    label: `${d.name} · ${d.phone}`,
  }))
  const customerOptions = (parties.data ?? [])
    .filter((p) => p.type === 'CUSTOMER')
    .map((p) => ({ value: p.id, label: p.name }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!vehicleId) return setError('Choose a vehicle.')
    if (!driverId) return setError('Choose a driver.')
    if (!origin.trim()) return setError('Where did the trip start?')
    if (!destination.trim()) return setError('Where did the trip end?')

    const customerAdvancePaise = rupeesToPaise(customerAdvance)
    if (customerAdvancePaise === null) return setError('The customer advance is not a number.')
    if (customerAdvancePaise > 0 && !partyId) {
      return setError(
        'A customer advance needs a customer. Pick one, or set the advance to zero.',
      )
    }

    const freightPaise = rupeesToPaise(freight) ?? 0
    const driverAdvancePaise = rupeesToPaise(driverAdvance) ?? 0

    if (distanceKm.trim() && Number.isNaN(Number(distanceKm))) {
      return setError('The distance is not a number.')
    }

    // Validate date format if provided (YYYY-MM-DD)
    if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      return setError('Invalid start date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      await api.post('/trips', {
        vehicleId,
        driverId,
        partyId: partyId || null,
        origin: origin.trim(),
        destination: destination.trim(),
        startDate: startDate || null,
        distanceKm: distanceKm.trim() ? Number(distanceKm) : null,
        freightAmount: freightPaise,
        customerAdvance: customerAdvancePaise,
        driverAdvance: driverAdvancePaise,
        notes: notes.trim() || null,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the trip.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Add a trip"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Add trip
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Vehicle" htmlFor="vehicle" required>
          <OptionSelect
            id="vehicle"
            value={vehicleId}
            onChange={setVehicleId}
            options={vehicleOptions}
            placeholder="Choose a vehicle"
          />
        </Field>

        <Field label="Driver" htmlFor="driver" required>
          <OptionSelect
            id="driver"
            value={driverId}
            onChange={setDriverId}
            options={driverOptions}
            placeholder="Choose a driver"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="From" htmlFor="origin" required>
            <Input
              id="origin"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Mumbai"
              required
            />
          </Field>
          <Field label="To" htmlFor="destination" required>
            <Input
              id="destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Pune"
              required
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date" htmlFor="startDate">
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </Field>
          <Field label="Distance" htmlFor="distance" hint="In kilometres.">
            <Input
              id="distance"
              type="number"
              step="0.1"
              min="0"
              inputMode="decimal"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              placeholder="150.5"
            />
          </Field>
        </div>

        <Field label="Freight" htmlFor="freight" required hint="What the customer owes for the trip.">
          <MoneyInput id="freight" value={freight} onChange={setFreight} />
        </Field>

        <Field
          label="Customer"
          htmlFor="party"
          hint="Needed to post the trip to the customer's ledger when it is completed."
        >
          <OptionSelect
            id="party"
            value={partyId}
            onChange={setPartyId}
            options={customerOptions}
            placeholder="No customer"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Advance from customer"
            htmlFor="customerAdvance"
            hint="Money already received. Not revenue."
          >
            <MoneyInput
              id="customerAdvance"
              value={customerAdvance}
              onChange={setCustomerAdvance}
            />
          </Field>
          <Field label="Advance to driver" htmlFor="driverAdvance" hint="Cash given to the driver.">
            <MoneyInput id="driverAdvance" value={driverAdvance} onChange={setDriverAdvance} />
          </Field>
        </div>

        <Field label="Notes" htmlFor="notes">
          <textarea
            id="notes"
            className="input min-h-[70px]"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything worth remembering about this trip"
          />
        </Field>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}
