/**
 * A single trip: the freight, the expenses, the profit, the driver's cash position,
 * and the button that closes it.
 *
 * The rules the backend enforces are visible here, because the operator needs to
 * know why an action is unavailable:
 *
 *  - A trip can only be closed once. After that its numbers never move again.
 *  - Closing a trip posts its freight to the customer's ledger. If the ledger is
 *    down, the trip stays open and the operator can simply try again — so the
 *    complete button says so rather than looking broken.
 *  - Expenses cannot be added to a closed trip.
 */

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Plus, Wallet } from 'lucide-react'
import { api, ApiError, today } from '../lib/api'
import {
  useDrivers,
  useInvalidateTrip,
  useParties,
  useTrip,
  useTripDriverCash,
  useTripExpenses,
  useTripProfit,
  useVehicles,
} from '../lib/queries'
import { label } from '../lib/labels'
import { formatMoney, rupeesToPaise } from '../lib/money'
import type { ExpenseCategory, PaidByType } from '../lib/types'
import { Button, ChoiceGroup, Field, Input, MoneyInput, OptionSelect, Textarea } from '../components/form'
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

const EXPENSE_CATEGORIES: readonly { value: ExpenseCategory; label: string }[] = [
  { value: 'FUEL', label: 'Fuel' },
  { value: 'TOLL', label: 'Toll' },
  { value: 'DRIVER_BATTA', label: 'Driver batta' },
  { value: 'REPAIR', label: 'Repair' },
  { value: 'LOADING', label: 'Loading' },
  { value: 'POLICE', label: 'Police / challan' },
  { value: 'OTHER', label: 'Other' },
]

const PAID_BY_OPTIONS: readonly { value: PaidByType; label: string }[] = [
  { value: 'DRIVER', label: 'Driver paid' },
  { value: 'OWNER', label: 'Owner paid' },
]

export function TripDetailPage() {
  const { id } = useParams<{ id: string }>()
  const trip = useTrip(id)
  const expenses = useTripExpenses(id)
  const profit = useTripProfit(id)
  const driverCash = useTripDriverCash(id)
  const vehicles = useVehicles()
  const drivers = useDrivers()
  const parties = useParties()
  const invalidate = useInvalidateTrip()

  const [addingExpense, setAddingExpense] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [completeError, setCompleteError] = useState('')
  const [busy, setBusy] = useState(false)

  if (trip.isLoading) return <LoadingState />
  if (trip.error) {
    return <ErrorState message={trip.error.message} onRetry={() => trip.refetch()} />
  }
  if (!trip.data) return <EmptyState title="Trip not found" />

  const t = trip.data
  const isClosed = t.status === 'COMPLETED'
  const vehicle = vehicles.data?.find((v) => v.id === t.vehicleId)
  const driver = drivers.data?.find((d) => d.id === t.driverId)
  const party = t.partyId ? parties.data?.find((p) => p.id === t.partyId) : undefined

  async function handleComplete() {
    setBusy(true)
    setCompleteError('')
    try {
      await api.post(`/trips/${t.id}/complete`)
      setCompleting(false)
      invalidate(t.id)
    } catch (err) {
      if (err instanceof ApiError) {
        // 502 means the ledger was unreachable and the trip stayed open — that is
        // the case where telling the operator to retry is the useful advice.
        setCompleteError(
          err.status === 502
            ? `${err.message} The trip is still open — try again in a moment.`
            : err.message,
        )
      } else {
        setCompleteError('Could not complete the trip.')
      }
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Link to="/trips" className="btn-ghost -ml-2">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All trips
      </Link>

      <PageHeader
        title={`${t.origin} → ${t.destination}`}
        description={`${vehicle?.regNo ?? '—'}${driver ? ` · ${driver.name}` : ''}${party ? ` · ${party.name}` : ''}`}
        actions={
          <>
            <Badge tone={TRIP_STATUS_TONE[t.status] ?? 'neutral'}>
              {label.tripStatus(t.status)}
            </Badge>
            {!isClosed && (
              <>
                <Button variant="secondary" onClick={() => setAddingExpense(true)}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Add expense
                </Button>
                <Button variant="primary" onClick={() => setCompleting(true)}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                  Complete trip
                </Button>
              </>
            )}
          </>
        }
      />

      {isClosed && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            This trip is closed. Its freight has been posted to the customer's ledger and
            its numbers cannot change.
          </p>
        </div>
      )}

      {/* --- the money --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Freight</p>
          <p className="mt-1.5 text-2xl font-semibold tnum text-ink-900">
            {formatMoney(t.freightAmount)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Expenses</p>
          <p className="mt-1.5 text-2xl font-semibold tnum text-ink-900">
            {profit.isLoading ? '—' : formatMoney(profit.data?.totalExpenses)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Profit</p>
          <p
            className={`mt-1.5 text-2xl font-semibold tnum ${
              (profit.data?.profit ?? 0) >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {profit.isLoading ? '—' : formatMoney(profit.data?.profit)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Distance</p>
          <p className="mt-1.5 text-2xl font-semibold tnum text-ink-900">
            {t.distanceKm != null ? `${t.distanceKm} km` : '—'}
          </p>
        </div>
      </section>

      {/* --- advances and driver cash --- */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="text-base font-semibold text-ink-900">Advances</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500">From customer</dt>
              <dd className="font-medium tnum text-ink-900">
                {formatMoney(t.customerAdvance)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">To driver</dt>
              <dd className="font-medium tnum text-ink-900">
                {formatMoney(t.driverAdvance)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-ink-500">
            An advance from the customer is money already received, so it is not counted
            as profit.
          </p>
        </div>

        <div className="card p-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <Wallet className="h-4 w-4" aria-hidden />
            Driver cash
          </h2>
          {driverCash.isLoading ? (
            <LoadingState />
          ) : driverCash.data ? (
            <>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-500">Advance given</dt>
                  <dd className="font-medium tnum text-ink-900">
                    {formatMoney(driverCash.data.driverAdvance)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-500">Spent by driver</dt>
                  <dd className="font-medium tnum text-ink-900">
                    {formatMoney(driverCash.data.spentByDriver)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-ink-200 pt-2">
                  <dt className="font-medium text-ink-700">Balance with driver</dt>
                  <dd
                    className={`font-semibold tnum ${
                      driverCash.data.balanceWithDriver < 0 ? 'text-red-700' : 'text-ink-900'
                    }`}
                  >
                    {formatMoney(driverCash.data.balanceWithDriver)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-ink-500">
                {driverCash.data.balanceWithDriver < 0
                  ? 'The driver spent their own money. The owner owes them this much.'
                  : 'The driver still holds this much of the owner’s cash.'}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-500">No driver cash recorded.</p>
          )}
        </div>
      </section>

      {/* --- expenses --- */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Expenses</h2>
          {!isClosed && (
            <Button variant="secondary" onClick={() => setAddingExpense(true)}>
              <Plus className="h-4 w-4" aria-hidden />
              Add expense
            </Button>
          )}
        </div>

        {expenses.isLoading ? (
          <LoadingState />
        ) : (expenses.data ?? []).length === 0 ? (
          <EmptyState
            title="No expenses yet"
            description={
              isClosed
                ? 'This trip closed with no expenses recorded.'
                : 'Fuel, tolls and batta recorded here come off the profit.'
            }
          />
        ) : (
          <Table>
            <thead className="bg-ink-50">
              <tr>
                <Th>Date</Th>
                <Th>Category</Th>
                <Th>Paid by</Th>
                <Th>Note</Th>
                <Th className="text-right">Amount</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {(expenses.data ?? []).map((e) => (
                <tr key={e.id}>
                  <Td className="tnum text-ink-600">{e.expenseDate ?? '—'}</Td>
                  <Td className="font-medium">{label.expenseCategory(e.category)}</Td>
                  <Td>
                    <Badge tone={e.paidBy === 'DRIVER' ? 'info' : 'neutral'}>
                      {label.paidBy(e.paidBy)}
                    </Badge>
                  </Td>
                  <Td className="max-w-[16rem] truncate text-ink-600">{e.note || '—'}</Td>
                  <Td numeric className="font-medium">
                    {formatMoney(e.amount)}
                  </Td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-ink-50 font-semibold">
              <tr>
                <Td className="font-semibold" colSpan={4}>
                  Total
                </Td>
                <Td numeric className="font-semibold">
                  {formatMoney(profit.data?.totalExpenses)}
                </Td>
              </tr>
            </tfoot>
          </Table>
        )}
      </section>

      {addingExpense && (
        <AddExpenseForm
          tripId={t.id}
          onClose={() => setAddingExpense(false)}
          onSaved={() => {
            setAddingExpense(false)
            invalidate(t.id)
          }}
        />
      )}

      {completing && (
        <Modal
          open
          title="Complete this trip?"
          onClose={() => setCompleting(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setCompleting(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleComplete} loading={busy}>
                Complete trip
              </Button>
            </>
          }
        >
          <p className="text-sm text-ink-700">
            Closing the trip records {formatMoney(t.freightAmount)} as freight earned
            {party ? (
              <>
                {' '}
                and posts it to <strong>{party.name}</strong>’s ledger
              </>
            ) : (
              '. No customer is set, so nothing will be posted to a ledger.'
            )}
            .
          </p>
          <p className="mt-3 text-sm text-ink-600">
            Once closed, the trip’s numbers cannot change and no more expenses can be
            added. If the ledger cannot be reached, the trip stays open and you can
            try again.
          </p>
          {completeError && (
            <div className="mt-3">
              <ErrorState message={completeError} />
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}

/**
 * Adds an expense to a trip.
 *
 * The clientRef is generated once, here, and sent with the request. The backend
 * treats a repeated clientRef as "already saved" (a 409), so a double-tapped
 * submit cannot charge the owner twice for one fill-up of diesel.
 */
function AddExpenseForm({
  tripId,
  onClose,
  onSaved,
}: {
  tripId: string
  onClose: () => void
  onSaved: () => void
}) {
  const [category, setCategory] = useState<ExpenseCategory>('FUEL')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState<PaidByType>('DRIVER')
  const [expenseDate, setExpenseDate] = useState(today())
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Generated once per form, not per submit, so a retry sends the same key.
  const [clientRef] = useState(() => crypto.randomUUID())

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const paise = rupeesToPaise(amount)
    if (paise === null || paise <= 0) {
      setError('Enter the amount spent.')
      return
    }

    // Validate date format if provided (YYYY-MM-DD)
    if (expenseDate && !/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) {
      return setError('Invalid expense date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      await api.post(`/trips/${tripId}/expenses`, {
        category,
        amount: paise,
        paidBy,
        expenseDate: expenseDate || null,
        note: note.trim() || null,
        clientRef,
      })
      onSaved()
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // The backend says a duplicate clientRef means "already submitted" — which
        // for this form means the expense did land. Not an error to show the user.
        onSaved()
        return
      }
      setError(err instanceof ApiError ? err.message : 'Could not save the expense.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Add an expense"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Save expense
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Category" htmlFor="category" required>
          <OptionSelect
            id="category"
            value={category}
            onChange={(v) => setCategory(v as ExpenseCategory)}
            options={EXPENSE_CATEGORIES}
          />
        </Field>

        <Field label="Amount" htmlFor="expenseAmount" required>
          <MoneyInput id="expenseAmount" value={amount} onChange={setAmount} />
        </Field>

        <Field label="Paid by" htmlFor="paidBy" required>
          <ChoiceGroup
            name="Paid by"
            value={paidBy}
            onChange={setPaidBy}
            options={PAID_BY_OPTIONS}
          />
        </Field>

        <Field label="Date" htmlFor="expenseDate">
          <Input
            id="expenseDate"
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
          />
        </Field>

        <Field label="Note" htmlFor="expenseNote">
          <Textarea
            id="expenseNote"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional"
          />
        </Field>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}
