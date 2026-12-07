/**
 * Compliance: the documents that are about to expire, and the ones that already have.
 *
 * An expired RC or fitness certificate is how a truck gets stopped on the highway,
 * so this screen leads with the expired list and treats "expiring soon" as the
 * early-warning channel.
 *
 * The backend exposes vehicle documents and driver documents separately, and there
 * is no write endpoint for driver documents — only vehicle documents can be added
 * from the dashboard.
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import {
  useDrivers,
  useExpiredDriverDocuments,
  useExpiredVehicleDocuments,
  useExpiringDriverDocuments,
  useExpiringVehicleDocuments,
  useInvalidateFleet,
  useVehicles,
} from '../lib/queries'
import { label } from '../lib/labels'
import type { DocType, VehicleDocument } from '../lib/types'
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
} from '../components/ui'

const DOC_TYPES: readonly { value: DocType; label: string }[] = [
  { value: 'RC', label: 'Registration certificate' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'PERMIT', label: 'Permit' },
  { value: 'FITNESS', label: 'Fitness' },
  { value: 'PUC', label: 'Pollution (PUC)' },
  { value: 'TAX', label: 'Tax' },
  { value: 'LICENCE', label: 'Licence' },
]

export function CompliancePage() {
  const expiredVehicles = useExpiredVehicleDocuments()
  const expiringVehicles = useExpiringVehicleDocuments(30)
  const expiredDrivers = useExpiredDriverDocuments()
  const expiringDrivers = useExpiringDriverDocuments(30)
  const invalidate = useInvalidateFleet()

  const [adding, setAdding] = useState(false)

  const loading =
    expiredVehicles.isLoading || expiringVehicles.isLoading || expiredDrivers.isLoading

  if (loading) return <LoadingState label="Checking compliance…" />

  const expiredCount =
    (expiredVehicles.data ?? []).length + (expiredDrivers.data ?? []).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="Compliance"
        description="Vehicle and driver documents that need attention"
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add vehicle document
          </Button>
        }
      />

      {expiredCount > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-900">
            {expiredCount} {expiredCount === 1 ? 'document has' : 'documents have'} expired.
          </p>
          <p className="mt-1 text-sm text-red-800">
            An expired document can get a vehicle stopped. Renew these before the next
            trip.
          </p>
        </div>
      )}

      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Expired vehicle documents</h2>
        </div>
        {(expiredVehicles.data ?? []).length === 0 ? (
          <EmptyState title="No expired vehicle documents" />
        ) : (
          <VehicleDocTable docs={expiredVehicles.data ?? []} />
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">
            Expiring within 30 days
          </h2>
        </div>
        {(expiringVehicles.data ?? []).length === 0 ? (
          <EmptyState title="Nothing expiring in the next 30 days" />
        ) : (
          <VehicleDocTable docs={expiringVehicles.data ?? []} />
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Expired driver documents</h2>
        </div>
        {(expiredDrivers.data ?? []).length === 0 ? (
          <EmptyState title="No expired driver documents" />
        ) : (
          <DriverDocTable docs={expiredDrivers.data ?? []} />
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">
            Driver documents expiring within 30 days
          </h2>
        </div>
        {(expiringDrivers.data ?? []).length === 0 ? (
          <EmptyState title="Nothing expiring in the next 30 days" />
        ) : (
          <DriverDocTable docs={expiringDrivers.data ?? []} />
        )}
      </section>

      {adding && (
        <AddDocumentForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            invalidate()
          }}
        />
      )}
    </div>
  )
}

function VehicleDocTable({ docs }: { docs: VehicleDocument[] }) {
  const vehicles = useVehicles()
  const reg = (id: string) => vehicles.data?.find((v) => v.id === id)?.regNo ?? '—'

  return (
    <Table>
      <thead className="bg-ink-50">
        <tr>
          <Th>Vehicle</Th>
          <Th>Document</Th>
          <Th>Number</Th>
          <Th>Issued</Th>
          <Th>Expires</Th>
          <Th>Status</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-ink-100">
        {docs.map((d) => {
          const days = daysUntil(d.expiryDate)
          const expired = days !== null && days < 0
          return (
            <tr key={d.id}>
              <Td>
                <Link to={`/vehicles/${d.vehicleId}`} className="font-medium text-brand-700 hover:underline">
                  {reg(d.vehicleId)}
                </Link>
              </Td>
              <Td>{label.docType(d.docType)}</Td>
              <Td className="text-ink-600">{d.docNo || '—'}</Td>
              <Td className="text-ink-600">{d.issueDate || '—'}</Td>
              <Td className="tnum font-medium">{d.expiryDate || '—'}</Td>
              <Td>
                <Badge tone={expired ? 'danger' : 'warning'}>
                  {expired ? 'Expired' : days !== null ? `${days}d left` : 'Expiring'}
                </Badge>
              </Td>
            </tr>
          )
        })}
      </tbody>
    </Table>
  )
}

function DriverDocTable({
  docs,
}: {
  docs: { id: string; driverId: string; docType: DocType; expiryDate: string | null }[]
}) {
  const drivers = useDrivers()
  const name = (id: string) => drivers.data?.find((d) => d.id === id)?.name ?? '—'

  return (
    <Table>
      <thead className="bg-ink-50">
        <tr>
          <Th>Driver</Th>
          <Th>Document</Th>
          <Th>Expires</Th>
          <Th>Status</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-ink-100">
        {docs.map((d) => {
          const days = daysUntil(d.expiryDate)
          const expired = days !== null && days < 0
          return (
            <tr key={d.id}>
              <Td className="font-medium">{name(d.driverId)}</Td>
              <Td>{label.docType(d.docType)}</Td>
              <Td className="tnum font-medium">{d.expiryDate || '—'}</Td>
              <Td>
                <Badge tone={expired ? 'danger' : 'warning'}>
                  {expired ? 'Expired' : days !== null ? `${days}d left` : 'Expiring'}
                </Badge>
              </Td>
            </tr>
          )
        })}
      </tbody>
    </Table>
  )
}

function AddDocumentForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const vehicles = useVehicles()
  const [vehicleId, setVehicleId] = useState('')
  const [docType, setDocType] = useState<DocType>('RC')
  const [docNo, setDocNo] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!vehicleId) return setError('Choose a vehicle.')

    // Validate date formats if provided (YYYY-MM-DD)
    if (issueDate && !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) {
      return setError('Invalid issue date format. Please use the date picker.')
    }
    if (expiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
      return setError('Invalid expiry date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      await api.post(`/vehicles/${vehicleId}/documents`, {
        docType,
        docNo: docNo.trim() || null,
        issueDate: issueDate || null,
        expiryDate: expiryDate || null,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the document.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Add a vehicle document"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Save document
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Vehicle" htmlFor="docVehicle" required>
          <OptionSelect
            id="docVehicle"
            value={vehicleId}
            onChange={setVehicleId}
            options={(vehicles.data ?? []).map((v) => ({
              value: v.id,
              label: `${v.regNo}${v.makeModel ? ` · ${v.makeModel}` : ''}`,
            }))}
            placeholder="Choose a vehicle"
          />
        </Field>

        <Field label="Document type" htmlFor="docType" required>
          <OptionSelect
            id="docType"
            value={docType}
            onChange={(v) => setDocType(v as DocType)}
            options={DOC_TYPES}
          />
        </Field>

        <Field label="Document number" htmlFor="docNo">
          <Input
            id="docNo"
            value={docNo}
            onChange={(e) => setDocNo(e.target.value)}
            placeholder="MH-12-2019-AB-1234"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Issue date" htmlFor="docIssue">
            <Input
              id="docIssue"
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </Field>
          <Field label="Expiry date" htmlFor="docExpiry">
            <Input
              id="docExpiry"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </Field>
        </div>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}

function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null
  const target = new Date(iso)
  if (Number.isNaN(target.getTime())) return null
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86_400_000)
}
