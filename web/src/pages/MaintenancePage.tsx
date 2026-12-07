/**
 * Maintenance: the service schedule and the open work orders.
 *
 * These are two different things on the backend and are kept apart here:
 *
 *  - A **service schedule** is planned work ("oil change every 5,000 km"). It has a
 *    due date or a due odometer reading, and it is marked done once.
 *  - A **work order** is actual work ("brake pads, ₹1,500, SP Motors"). It moves
 *    through OPEN → IN_PROGRESS → COMPLETED, and the vehicle comes off the road
 *    while it is open.
 */

import { useState } from 'react'
import { CheckCircle2, Plus, Wrench } from 'lucide-react'
import { api, ApiError, today } from '../lib/api'
import {
  useDueSoonMaintenance,
  useInvalidateFleet,
  useMaintenance,
  useOpenWorkOrders,
  useVehicles,
} from '../lib/queries'
import { label } from '../lib/labels'
import { formatMoney, rupeesToPaise } from '../lib/money'
import type { MaintenanceType, WorkOrder, WorkOrderStatus } from '../lib/types'
import { Button, Field, Input, MoneyInput, OptionSelect } from '../components/form'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  SCHEDULE_STATUS_TONE,
  Table,
  Td,
  Th,
  WORK_ORDER_STATUS_TONE,
} from '../components/ui'

const MAINTENANCE_TYPES: readonly { value: MaintenanceType; label: string }[] = [
  { value: 'ROUTINE_SERVICE', label: 'Routine service' },
  { value: 'REPAIR', label: 'Repair' },
  { value: 'BODY_WORK', label: 'Body work' },
  { value: 'TYRES', label: 'Tyres' },
  { value: 'OVERHAUL', label: 'Overhaul' },
]

export function MaintenancePage() {
  const schedule = useMaintenance()
  const dueSoon = useDueSoonMaintenance(30)
  const workOrders = useOpenWorkOrders()
  const invalidate = useInvalidateFleet()

  const [scheduling, setScheduling] = useState(false)
  const [raising, setRaising] = useState(false)
  const [servicing, setServicing] = useState<string | null>(null)

  if (schedule.isLoading) return <LoadingState label="Loading maintenance…" />
  if (schedule.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Maintenance" />
        <ErrorState message={schedule.error.message} onRetry={() => schedule.refetch()} />
      </div>
    )
  }

  const pending = (schedule.data ?? []).filter((m) => m.status !== 'SERVICED')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Maintenance"
        description="Service schedules and open work orders"
        actions={
          <>
            <Button variant="secondary" onClick={() => setScheduling(true)}>
              <Plus className="h-4 w-4" aria-hidden />
              Schedule service
            </Button>
            <Button variant="primary" onClick={() => setRaising(true)}>
              <Wrench className="h-4 w-4" aria-hidden />
              Raise work order
            </Button>
          </>
        }
      />

      {/* --- due soon --- */}
      {(dueSoon.data ?? []).length > 0 && (
        <section className="card overflow-hidden border-amber-200">
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-3">
            <h2 className="text-base font-semibold text-amber-900">
              Falling due in the next 30 days
            </h2>
          </div>
          <ul className="divide-y divide-ink-100">
            {(dueSoon.data ?? []).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800">{m.description}</p>
                  <p className="text-xs text-ink-500">
                    {label.maintenanceType(m.type)}
                    {m.dueDate ? ` · due ${m.dueDate}` : ''}
                    {m.dueOdometerKm != null ? ` · at ${m.dueOdometerKm} km` : ''}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => setServicing(m.id)}>
                  Mark done
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* --- work orders --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Open work orders</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            A vehicle with an open work order is off the road and earns nothing.
          </p>
        </div>
        {workOrders.isLoading ? (
          <LoadingState />
        ) : (workOrders.data ?? []).length === 0 ? (
          <EmptyState title="No open work orders" description="Every vehicle is on the road." />
        ) : (
          <Table>
            <thead className="bg-ink-50">
              <tr>
                <Th>Description</Th>
                <Th>Vehicle</Th>
                <Th>Garage</Th>
                <Th>Scheduled</Th>
                <Th className="text-right">Cost</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {(workOrders.data ?? []).map((wo) => (
                <WorkOrderRow key={wo.id} workOrder={wo} onChanged={() => invalidate()} />
              ))}
            </tbody>
          </Table>
        )}
      </section>

      {/* --- full schedule --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Service schedule</h2>
        </div>
        {pending.length === 0 ? (
          <EmptyState title="Nothing scheduled" />
        ) : (
          <Table>
            <thead className="bg-ink-50">
              <tr>
                <Th>Description</Th>
                <Th>Vehicle</Th>
                <Th>Due</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {pending.map((m) => (
                <tr key={m.id}>
                  <Td>
                    <p className="font-medium">{m.description}</p>
                    <p className="text-xs text-ink-500">{label.maintenanceType(m.type)}</p>
                  </Td>
                  <Td className="text-ink-600">
                    <VehicleReg vehicleId={m.vehicleId} />
                  </Td>
                  <Td className="text-ink-600">
                    {m.dueDate ?? (m.dueOdometerKm != null ? `${m.dueOdometerKm} km` : '—')}
                  </Td>
                  <Td>
                    <Badge tone={SCHEDULE_STATUS_TONE[m.status] ?? 'neutral'}>
                      {label.scheduleStatus(m.status)}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <Button variant="ghost" onClick={() => setServicing(m.id)}>
                      Mark done
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>

      {scheduling && (
        <ScheduleForm
          onClose={() => setScheduling(false)}
          onSaved={() => {
            setScheduling(false)
            invalidate()
          }}
        />
      )}

      {raising && (
        <WorkOrderForm
          onClose={() => setRaising(false)}
          onSaved={() => {
            setRaising(false)
            invalidate()
          }}
        />
      )}

      {servicing && (
        <MarkServicedForm
          scheduleId={servicing}
          onClose={() => setServicing(null)}
          onSaved={() => {
            setServicing(null)
            invalidate()
          }}
        />
      )}
    </div>
  )
}

/** A row of the work-order table, with the status control inline. */
function WorkOrderRow({
  workOrder,
  onChanged,
}: {
  workOrder: WorkOrder
  onChanged: () => void
}) {
  const [busy, setBusy] = useState(false)
  const vehicles = useVehicles()

  async function setStatus(status: WorkOrderStatus) {
    setBusy(true)
    try {
      await api.put(`/work-orders/${workOrder.id}`, { status })
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  const reg = vehicles.data?.find((v) => v.id === workOrder.vehicleId)?.regNo ?? '—'

  return (
    <tr>
      <Td>
        <p className="font-medium">{workOrder.description}</p>
        <p className="text-xs text-ink-500">{label.maintenanceType(workOrder.type)}</p>
      </Td>
      <Td className="text-ink-600">{reg}</Td>
      <Td className="text-ink-600">{workOrder.garageName || '—'}</Td>
      <Td className="text-ink-600">{workOrder.scheduledFor || '—'}</Td>
      <Td numeric>{workOrder.costAmount != null ? formatMoney(workOrder.costAmount) : '—'}</Td>
      <Td>
        <Badge tone={WORK_ORDER_STATUS_TONE[workOrder.status] ?? 'neutral'}>
          {label.workOrderStatus(workOrder.status)}
        </Badge>
      </Td>
      <Td className="text-right">
        {workOrder.status === 'OPEN' && (
          <Button variant="secondary" onClick={() => setStatus('IN_PROGRESS')} loading={busy}>
            Start
          </Button>
        )}
        {workOrder.status === 'IN_PROGRESS' && (
          <Button variant="secondary" onClick={() => setStatus('COMPLETED')} loading={busy}>
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            Complete
          </Button>
        )}
      </Td>
    </tr>
  )
}

/** Looks up a vehicle's registration number from the cached vehicle list. */
function VehicleReg({ vehicleId }: { vehicleId: string }) {
  const vehicles = useVehicles()
  return <>{vehicles.data?.find((v) => v.id === vehicleId)?.regNo ?? '—'}</>
}

function ScheduleForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const vehicles = useVehicles()
  const [vehicleId, setVehicleId] = useState('')
  const [type, setType] = useState<MaintenanceType>('ROUTINE_SERVICE')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [dueOdometerKm, setDueOdometerKm] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!vehicleId) return setError('Choose a vehicle.')
    if (!description.trim()) return setError('Describe the service.')
    // The backend requires at least one of these two.
    if (!dueDate && !dueOdometerKm.trim()) {
      return setError('Give a due date, an odometer reading, or both.')
    }

    // Validate date format if provided (YYYY-MM-DD)
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return setError('Invalid date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      await api.post(`/vehicles/${vehicleId}/maintenance`, {
        type,
        description: description.trim(),
        dueDate: dueDate || null,
        dueOdometerKm: dueOdometerKm.trim() ? Number(dueOdometerKm) : null,
        notes: notes.trim() || null,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not schedule the service.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Schedule a service"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Schedule
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Vehicle" htmlFor="schedVehicle" required>
          <OptionSelect
            id="schedVehicle"
            value={vehicleId}
            onChange={setVehicleId}
            options={(vehicles.data ?? []).map((v) => ({
              value: v.id,
              label: `${v.regNo}${v.makeModel ? ` · ${v.makeModel}` : ''}`,
            }))}
            placeholder="Choose a vehicle"
          />
        </Field>

        <Field label="Type" htmlFor="schedType" required>
          <OptionSelect
            id="schedType"
            value={type}
            onChange={(v) => setType(v as MaintenanceType)}
            options={MAINTENANCE_TYPES}
          />
        </Field>

        <Field label="Description" htmlFor="schedDesc" required>
          <Input
            id="schedDesc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Oil change"
            required
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date" htmlFor="schedDate">
            <Input
              id="schedDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
          <Field label="Due at" htmlFor="schedOdo" hint="Odometer reading, in km.">
            <Input
              id="schedOdo"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={dueOdometerKm}
              onChange={(e) => setDueOdometerKm(e.target.value)}
              placeholder="10000"
            />
          </Field>
        </div>

        <Field label="Notes" htmlFor="schedNotes">
          <textarea
            id="schedNotes"
            className="input min-h-[70px]"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional"
          />
        </Field>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}

function WorkOrderForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const vehicles = useVehicles()
  const [vehicleId, setVehicleId] = useState('')
  const [type, setType] = useState<MaintenanceType>('REPAIR')
  const [description, setDescription] = useState('')
  const [scheduledFor, setScheduledFor] = useState('')
  const [odometerKm, setOdometerKm] = useState('')
  const [cost, setCost] = useState('')
  const [garageName, setGarageName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!vehicleId) return setError('Choose a vehicle.')
    if (!description.trim()) return setError('Describe the work.')

    // Validate date format if provided (YYYY-MM-DD)
    if (scheduledFor && !/^\d{4}-\d{2}-\d{2}$/.test(scheduledFor)) {
      return setError('Invalid date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      await api.post(`/vehicles/${vehicleId}/work-orders`, {
        type,
        description: description.trim(),
        scheduledFor: scheduledFor || null,
        odometerKm: odometerKm.trim() ? Number(odometerKm) : null,
        costAmount: rupeesToPaise(cost),
        garageName: garageName.trim() || null,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not raise the work order.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Raise a work order"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Raise work order
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Vehicle" htmlFor="woVehicle" required>
          <OptionSelect
            id="woVehicle"
            value={vehicleId}
            onChange={setVehicleId}
            options={(vehicles.data ?? []).map((v) => ({
              value: v.id,
              label: `${v.regNo}${v.makeModel ? ` · ${v.makeModel}` : ''}`,
            }))}
            placeholder="Choose a vehicle"
          />
        </Field>

        <Field label="Type" htmlFor="woType" required>
          <OptionSelect
            id="woType"
            value={type}
            onChange={(v) => setType(v as MaintenanceType)}
            options={MAINTENANCE_TYPES}
          />
        </Field>

        <Field label="Description" htmlFor="woDesc" required>
          <Input
            id="woDesc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brake pads"
            required
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Scheduled for" htmlFor="woDate">
            <Input
              id="woDate"
              type="date"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
            />
          </Field>
          <Field label="Odometer" htmlFor="woOdo" hint="In km.">
            <Input
              id="woOdo"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={odometerKm}
              onChange={(e) => setOdometerKm(e.target.value)}
              placeholder="12000"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cost" htmlFor="woCost">
            <MoneyInput id="woCost" value={cost} onChange={setCost} />
          </Field>
          <Field label="Garage" htmlFor="woGarage">
            <Input
              id="woGarage"
              value={garageName}
              onChange={(e) => setGarageName(e.target.value)}
              placeholder="SP Motors"
            />
          </Field>
        </div>

        <p className="text-xs text-ink-500">
          Raising a work order takes the vehicle off the road straight away.
        </p>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}

function MarkServicedForm({
  scheduleId,
  onClose,
  onSaved,
}: {
  scheduleId: string
  onClose: () => void
  onSaved: () => void
}) {
  const [servicedOn, setServicedOn] = useState(today())
  const [odometerKm, setOdometerKm] = useState('')
  const [cost, setCost] = useState('')
  const [garageName, setGarageName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    // Validate date format if provided (YYYY-MM-DD)
    if (servicedOn && !/^\d{4}-\d{2}-\d{2}$/.test(servicedOn)) {
      return setError('Invalid date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      await api.post(`/maintenance/${scheduleId}/serviced`, {
        servicedOn: servicedOn || null,
        odometerKm: odometerKm.trim() ? Number(odometerKm) : null,
        costAmount: rupeesToPaise(cost),
        garageName: garageName.trim() || null,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not mark the service done.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Mark the service done"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Mark done
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Serviced on" htmlFor="svcDate">
          <Input
            id="svcDate"
            type="date"
            value={servicedOn}
            onChange={(e) => setServicedOn(e.target.value)}
          />
        </Field>

        <Field
          label="Odometer reading"
          htmlFor="svcOdo"
          hint="This becomes the vehicle's new service baseline."
        >
          <Input
            id="svcOdo"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={odometerKm}
            onChange={(e) => setOdometerKm(e.target.value)}
            placeholder="10500"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cost" htmlFor="svcCost">
            <MoneyInput id="svcCost" value={cost} onChange={setCost} />
          </Field>
          <Field label="Garage" htmlFor="svcGarage">
            <Input
              id="svcGarage"
              value={garageName}
              onChange={(e) => setGarageName(e.target.value)}
              placeholder="SP Motors"
            />
          </Field>
        </div>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}
