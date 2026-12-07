/**
 * The vehicles screen.
 *
 * The list is the fleet at a glance; the row opens a detail drawer where the
 * vehicle's documents, service schedule, work orders and vehicle-level costs live.
 *
 * Note on the vehicle `type`: the backend stores it as free text (there is no
 * VehicleType enum on the server), so the form offers suggestions but accepts
 * anything.
 */

import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FileText, Plus, Search, Trash2, Wrench } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import {
  useInvalidateFleet,
  useVehicles,
  useVehicle,
  useVehicleExpenses,
  useVehicleMaintenance,
  useVehicleWorkOrders,
} from '../lib/queries'
import { VEHICLE_TYPE_SUGGESTIONS, label, vehicleTypeLabel } from '../lib/labels'
import { formatMoney, formatTons } from '../lib/money'
import type { Vehicle, VehicleStatus } from '../lib/types'
import { Button, Field, Input, OptionSelect } from '../components/form'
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
  VEHICLE_STATUS_TONE,
} from '../components/ui'

const STATUS_OPTIONS: readonly { value: VehicleStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'In service' },
  { value: 'IDLE', label: 'Idle' },
  { value: 'IN_SERVICE', label: 'Off the road' },
  { value: 'RETIRED', label: 'Retired' },
]

export function VehiclesPage() {
  const vehicles = useVehicles()
  const invalidate = useInvalidateFleet()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [creating, setCreating] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Vehicle | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const list = vehicles.data ?? []
    const q = search.trim().toLowerCase()
    return list.filter((v) => {
      if (statusFilter && v.status !== statusFilter) return false
      if (!q) return true
      return (
        v.regNo.toLowerCase().includes(q) ||
        (v.makeModel ?? '').toLowerCase().includes(q) ||
        (v.type ?? '').toLowerCase().includes(q)
      )
    })
  }, [vehicles.data, search, statusFilter])

  async function handleDelete() {
    if (!confirmDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await api.del(`/vehicles/${confirmDelete.id}`)
      setConfirmDelete(null)
      invalidate(confirmDelete.id)
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Could not remove the vehicle.')
    } finally {
      setDeleting(false)
    }
  }

  if (vehicles.isLoading) return <LoadingState label="Loading the fleet…" />
  if (vehicles.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Vehicles" />
        <ErrorState message={vehicles.error.message} onRetry={() => vehicles.refetch()} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vehicles"
        description={`${vehicles.data?.length ?? 0} in the fleet`}
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add vehicle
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
            placeholder="Search by registration number or model"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search vehicles"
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
            title={vehicles.data?.length ? 'No vehicles match' : 'No vehicles yet'}
            description={
              vehicles.data?.length
                ? 'Try a different search term or clear the status filter.'
                : 'Add your first vehicle to start assigning trips and tracking servicing.'
            }
            action={
              vehicles.data?.length ? null : (
                <Button variant="primary" onClick={() => setCreating(true)}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Add vehicle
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
                <Th>Registration</Th>
                <Th>Type</Th>
                <Th>Model</Th>
                <Th className="text-right">Capacity</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-ink-50">
                  <Td>
                    <Link
                      to={`/vehicles/${v.id}`}
                      className="font-semibold text-brand-700 hover:underline"
                    >
                      {v.regNo}
                    </Link>
                  </Td>
                  <Td>{vehicleTypeLabel(v.type)}</Td>
                  <Td className="text-ink-600">{v.makeModel || '—'}</Td>
                  <Td numeric>{formatTons(v.capacityTons)}</Td>
                  <Td>
                    <Badge tone={VEHICLE_STATUS_TONE[v.status] ?? 'neutral'}>
                      {label.vehicleStatus(v.status)}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link to={`/vehicles/${v.id}`} className="btn-ghost px-2">
                        <Wrench className="h-4 w-4" aria-hidden />
                        <span className="sr-only">Details for {v.regNo}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(v)
                          setDeleteError('')
                        }}
                        className="btn-ghost px-2"
                      >
                        Edit
                        <span className="sr-only"> {v.regNo}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDelete(v)
                          setDeleteError('')
                        }}
                        className="btn-ghost px-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                        <span className="sr-only">Remove {v.regNo}</span>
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
        <VehicleForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            invalidate()
          }}
        />
      )}

      {editing && (
        <VehicleForm
          vehicle={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            invalidate(editing.id)
          }}
        />
      )}

      {confirmDelete && (
        <Modal
          open
          title="Remove this vehicle?"
          onClose={() => setConfirmDelete(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDelete} loading={deleting}>
                Remove
              </Button>
            </>
          }
        >
          <p className="text-sm text-ink-700">
            <strong>{confirmDelete.regNo}</strong> will be taken out of the fleet.
          </p>
          <p className="mt-2 text-sm text-ink-600">
            The record is not erased — it is marked deleted so the history behind past
            trips and payments stays auditable. Past trips keep referring to it.
          </p>
          {deleteError && (
            <div className="mt-3">
              <ErrorState message={deleteError} />
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}

/** Create or edit a vehicle. The registration number is not editable after creation. */
function VehicleForm({
  vehicle,
  onClose,
  onSaved,
}: {
  vehicle?: Vehicle
  onClose: () => void
  onSaved: () => void
}) {
  const [regNo, setRegNo] = useState(vehicle?.regNo ?? '')
  const [type, setType] = useState(vehicle?.type ?? '')
  const [makeModel, setMakeModel] = useState(vehicle?.makeModel ?? '')
  const [capacity, setCapacity] = useState(
    vehicle?.capacityTons != null ? String(vehicle.capacityTons) : '',
  )
  const [status, setStatus] = useState<VehicleStatus>(vehicle?.status ?? 'IDLE')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!vehicle && !regNo.trim()) {
      setError('The registration number is required.')
      return
    }
    if (!type.trim()) {
      setError('The vehicle type is required.')
      return
    }

    const capacityNum = capacity.trim() ? Number(capacity) : null
    if (capacityNum !== null && (Number.isNaN(capacityNum) || capacityNum < 0)) {
      setError('Capacity must be a number of tonnes.')
      return
    }

    setBusy(true)
    try {
      if (vehicle) {
        await api.put(`/vehicles/${vehicle.id}`, {
          makeModel: makeModel.trim() || null,
          capacityTons: capacityNum,
          status,
        })
      } else {
        await api.post('/vehicles', {
          regNo: regNo.trim(),
          type: type.trim(),
          makeModel: makeModel.trim() || null,
          capacityTons: capacityNum,
        })
      }
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the vehicle.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title={vehicle ? `Edit ${vehicle.regNo}` : 'Add a vehicle'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            {vehicle ? 'Save changes' : 'Add vehicle'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Registration number" htmlFor="regNo" required>
          <Input
            id="regNo"
            value={regNo}
            onChange={(e) => setRegNo(e.target.value)}
            placeholder="MH-12-AB-1234"
            disabled={Boolean(vehicle)}
            required
          />
          {vehicle && (
            <p className="mt-1 text-xs text-ink-500">
              The registration number cannot be changed — it appears on every document
              and the paperwork has to match.
            </p>
          )}
        </Field>

        <Field label="Type" htmlFor="type" required>
          <Input
            id="type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            placeholder="TRUCK"
            list="vehicle-types"
            required
          />
          <datalist id="vehicle-types">
            {VEHICLE_TYPE_SUGGESTIONS.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>

        <Field label="Make and model" htmlFor="makeModel">
          <Input
            id="makeModel"
            value={makeModel}
            onChange={(e) => setMakeModel(e.target.value)}
            placeholder="Tata 407"
          />
        </Field>

        <Field
          label="Capacity"
          htmlFor="capacity"
          hint="In tonnes. Leave empty if it does not apply."
        >
          <Input
            id="capacity"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            placeholder="2.5"
          />
        </Field>

        {vehicle && (
          <Field label="Status" htmlFor="status">
            <OptionSelect
              id="status"
              value={status}
              onChange={(v) => setStatus(v as VehicleStatus)}
              options={STATUS_OPTIONS}
            />
          </Field>
        )}

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}

/** The vehicle detail screen. */
export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const vehicle = useVehicle(id)
  const navigate = useNavigate()

  if (vehicle.isLoading) return <LoadingState />
  if (vehicle.error) {
    return <ErrorState message={vehicle.error.message} onRetry={() => vehicle.refetch()} />
  }
  if (!vehicle.data) return <EmptyState title="Vehicle not found" />

  const v = vehicle.data

  return (
    <div className="space-y-5">
      <PageHeader
        title={v.regNo}
        description={`${vehicleTypeLabel(v.type)}${v.makeModel ? ` · ${v.makeModel}` : ''}`}
        actions={
          <>
            <Link to="/vehicles" className="btn-secondary">
              Back to fleet
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Status</p>
          <div className="mt-2">
            <Badge tone={VEHICLE_STATUS_TONE[v.status] ?? 'neutral'}>
              {label.vehicleStatus(v.status)}
            </Badge>
          </div>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Capacity</p>
          <p className="mt-1.5 text-2xl font-semibold tnum text-ink-900">
            {formatTons(v.capacityTons)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Last service</p>
          <p className="mt-1.5 text-2xl font-semibold tnum text-ink-900">
            {v.lastServiceOdometerKm != null ? `${v.lastServiceOdometerKm} km` : '—'}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Documents</p>
          <Link to={`/vehicles/${v.id}/documents`} className="btn-secondary mt-2">
            <FileText className="h-4 w-4" aria-hidden />
            Manage documents
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <VehiclePanels vehicleId={v.id} />
      </div>

      <button type="button" onClick={() => navigate('/vehicles')} className="btn-ghost">
        Back
      </button>
    </div>
  )
}

/** The vehicle's service schedule, work orders and vehicle-level costs. */
function VehiclePanels({ vehicleId }: { vehicleId: string }) {
  const maintenance = useVehicleMaintenance(vehicleId)
  const workOrders = useVehicleWorkOrders(vehicleId)
  const expenses = useVehicleExpenses(vehicleId)

  return (
    <>
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Service schedule</h2>
        </div>
        {maintenance.isLoading ? (
          <LoadingState />
        ) : (maintenance.data ?? []).length === 0 ? (
          <EmptyState title="No services scheduled" />
        ) : (
          <ul className="divide-y divide-ink-100">
            {(maintenance.data ?? []).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800">{m.description}</p>
                  <p className="text-xs text-ink-500">
                    {label.maintenanceType(m.type)}
                    {m.dueDate ? ` · due ${m.dueDate}` : ''}
                    {m.dueOdometerKm != null ? ` · at ${m.dueOdometerKm} km` : ''}
                  </p>
                </div>
                <Badge tone={m.status === 'DUE' ? 'warning' : m.status === 'SERVICED' ? 'success' : 'neutral'}>
                  {label.scheduleStatus(m.status)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Work orders</h2>
        </div>
        {workOrders.isLoading ? (
          <LoadingState />
        ) : (workOrders.data ?? []).length === 0 ? (
          <EmptyState title="No work orders" />
        ) : (
          <ul className="divide-y divide-ink-100">
            {(workOrders.data ?? []).map((wo) => (
              <li key={wo.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800">{wo.description}</p>
                  <p className="text-xs text-ink-500">
                    {label.maintenanceType(wo.type)}
                    {wo.garageName ? ` · ${wo.garageName}` : ''}
                  </p>
                </div>
                <Badge
                  tone={
                    wo.status === 'OPEN'
                      ? 'danger'
                      : wo.status === 'IN_PROGRESS'
                        ? 'warning'
                        : wo.status === 'COMPLETED'
                          ? 'success'
                          : 'neutral'
                  }
                >
                  {label.workOrderStatus(wo.status)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card overflow-hidden lg:col-span-2">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Vehicle costs</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            EMI, insurance and servicing. These belong to the vehicle, not to a trip, so
            they never change a trip's profit.
          </p>
        </div>
        {expenses.isLoading ? (
          <LoadingState />
        ) : (expenses.data ?? []).length === 0 ? (
          <EmptyState title="No vehicle costs recorded" />
        ) : (
          <ul className="divide-y divide-ink-100">
            {(expenses.data ?? []).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800">
                    {label.vehicleExpenseCategory(e.category)}
                  </p>
                  <p className="text-xs text-ink-500">
                    {e.expenseDate ?? '—'}
                    {e.note ? ` · ${e.note}` : ''}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tnum text-ink-900">
                  {formatMoney(e.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
