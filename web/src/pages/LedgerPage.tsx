/**
 * The ledger: who owes what, and every entry behind it.
 *
 * The balance convention matters here and the screen states it plainly: a positive
 * balance means the party owes the operator money. Debits increase what they owe;
 * credits are payments received.
 *
 * A party that is a customer receives the trips' freight when a trip is closed. A
 * manual entry is for everything else — a cash receipt at the office, a part
 * payment, a credit note.
 */

import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Search } from 'lucide-react'
import { api, ApiError, today } from '../lib/api'
import {
  useInvalidateLedger,
  useParties,
  useParty,
  usePartyEntries,
  useReminders,
} from '../lib/queries'
import { label } from '../lib/labels'
import { formatMoney, rupeesToPaise } from '../lib/money'
import type { EntryType, Party, PartyType, PaymentMode } from '../lib/types'
import { Button, Field, Input, MoneyInput, OptionSelect } from '../components/form'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  REMINDER_STATUS_TONE,
  Table,
  Td,
  Th,
} from '../components/ui'

const PARTY_TYPE_OPTIONS: readonly { value: PartyType; label: string }[] = [
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'SUPPLIER', label: 'Supplier' },
  { value: 'DRIVER', label: 'Driver' },
]

const ENTRY_TYPE_OPTIONS: readonly { value: EntryType; label: string }[] = [
  { value: 'DEBIT', label: 'Debit — they owe more' },
  { value: 'CREDIT', label: 'Credit — they paid' },
]

const PAYMENT_MODE_OPTIONS: readonly { value: PaymentMode; label: string }[] = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK', label: 'Bank transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
]

export function LedgerPage() {
  const parties = useParties()
  const reminders = useReminders()
  const invalidate = useInvalidateLedger()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [creating, setCreating] = useState(false)
  const [reminding, setReminding] = useState<Party | null>(null)

  const filtered = useMemo(() => {
    const list = parties.data ?? []
    const q = search.trim().toLowerCase()
    return list.filter((p) => {
      if (typeFilter && p.type !== typeFilter) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.gstNo ?? '').toLowerCase().includes(q) ||
        (p.phone ?? '').includes(q)
      )
    })
  }, [parties.data, search, typeFilter])

  if (parties.isLoading) return <LoadingState label="Loading the ledger…" />
  if (parties.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Ledger" />
        <ErrorState message={parties.error.message} onRetry={() => parties.refetch()} />
      </div>
    )
  }

  const totalOutstanding = (parties.data ?? [])
    .filter((p) => p.currentBalance > 0)
    .reduce((sum, p) => sum + p.currentBalance, 0)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ledger"
        description="Customers, suppliers and what they owe"
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add party
          </Button>
        }
      />

      <div className="card p-4">
        <p className="text-sm font-medium text-ink-500">Total outstanding</p>
        <p className="mt-1 text-3xl font-semibold tracking-tight tnum text-ink-900">
          {formatMoney(totalOutstanding)}
        </p>
        <p className="mt-1 text-xs text-ink-500">
          Across {(parties.data ?? []).filter((p) => p.currentBalance > 0).length} parties with
          a positive balance.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden
          />
          <input
            className="input pl-9"
            placeholder="Search by name, GST number or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search parties"
          />
        </div>
        <div className="sm:w-48">
          <OptionSelect
            value={typeFilter}
            onChange={setTypeFilter}
            options={PARTY_TYPE_OPTIONS}
            placeholder="All types"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            title={parties.data?.length ? 'No parties match' : 'No parties yet'}
            description={
              parties.data?.length
                ? 'Try a different search term or clear the type filter.'
                : 'Add the customers and suppliers you deal with. Trips post their freight to a customer automatically.'
            }
            action={
              parties.data?.length ? null : (
                <Button variant="primary" onClick={() => setCreating(true)}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Add party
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
                <Th>Type</Th>
                <Th>GST number</Th>
                <Th>Phone</Th>
                <Th className="text-right">Balance</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-ink-50">
                  <Td>
                    <Link to={`/ledger/${p.id}`} className="font-medium text-brand-700 hover:underline">
                      {p.name}
                    </Link>
                  </Td>
                  <Td>
                    <Badge tone={p.type === 'CUSTOMER' ? 'info' : 'neutral'}>
                      {label.partyType(p.type)}
                    </Badge>
                  </Td>
                  <Td className="tnum text-ink-600">{p.gstNo || '—'}</Td>
                  <Td className="tnum text-ink-600">{p.phone || '—'}</Td>
                  <Td
                    numeric
                    className={`font-semibold ${
                      p.currentBalance > 0
                        ? 'text-amber-700'
                        : p.currentBalance < 0
                          ? 'text-emerald-700'
                          : 'text-ink-600'
                    }`}
                  >
                    {formatMoney(p.currentBalance)}
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" onClick={() => setReminding(p)}>
                        Remind
                      </Button>
                      <Link to={`/ledger/${p.id}`} className="btn-ghost px-2">
                        Open
                        <span className="sr-only"> {p.name}</span>
                      </Link>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      {/* --- reminders --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Payment reminders</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Reminders are recorded here. Nothing is sent yet — the notification service
            is not built.
          </p>
        </div>
        {reminders.isLoading ? (
          <LoadingState />
        ) : (reminders.data ?? []).length === 0 ? (
          <EmptyState title="No pending reminders" />
        ) : (
          <ul className="divide-y divide-ink-100">
            {(reminders.data ?? []).map((r) => {
              const party = parties.data?.find((p) => p.id === r.partyId)
              return (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-800">
                      {party?.name ?? 'Unknown party'}
                    </p>
                    <p className="text-xs text-ink-500">
                      {formatMoney(r.amount)} · due {r.dueDate ?? '—'}
                      {r.channel ? ` · ${label.reminderChannel(r.channel)}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={REMINDER_STATUS_TONE[r.status] ?? 'neutral'}>
                      {label.reminderStatus(r.status)}
                    </Badge>
                    <MarkSentButton id={r.id} onDone={invalidate} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {creating && (
        <PartyForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            invalidate()
          }}
        />
      )}

      {reminding && (
        <ReminderForm
          party={reminding}
          onClose={() => setReminding(null)}
          onSaved={() => {
            setReminding(null)
            invalidate()
          }}
        />
      )}
    </div>
  )
}

/**
 * Marks a reminder as sent.
 *
 * The endpoint takes `success` as a query parameter, not a body, and the backend
 * records the attempt either way. Since nothing actually sends the message yet,
 * this is honest bookkeeping rather than a lie about delivery.
 */
function MarkSentButton({ id, onDone }: { id: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false)

  async function markSent() {
    setBusy(true)
    try {
      await api.post(`/reminders/${id}/sent`, undefined, { query: { success: true } })
      onDone()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="secondary" onClick={markSent} loading={busy}>
      Mark sent
    </Button>
  )
}

/** A single party: their balance and every entry behind it. */
export function PartyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const party = useParty(id)
  const entries = usePartyEntries(id)
  const invalidate = useInvalidateLedger()

  const [adding, setAdding] = useState(false)

  if (party.isLoading) return <LoadingState />
  if (party.error) {
    return <ErrorState message={party.error.message} onRetry={() => party.refetch()} />
  }
  if (!party.data) return <EmptyState title="Party not found" />

  const p = party.data

  return (
    <div className="space-y-5">
      <Link to="/ledger" className="btn-ghost -ml-2">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All parties
      </Link>

      <PageHeader
        title={p.name}
        description={`${label.partyType(p.type)}${p.gstNo ? ` · GST ${p.gstNo}` : ''}${p.phone ? ` · ${p.phone}` : ''}`}
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add entry
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Current balance</p>
          <p
            className={`mt-1.5 text-2xl font-semibold tnum ${
              p.currentBalance > 0 ? 'text-amber-700' : 'text-ink-900'
            }`}
          >
            {formatMoney(p.currentBalance)}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {p.currentBalance > 0
              ? 'They owe this much.'
              : p.currentBalance < 0
                ? 'They are in credit.'
                : 'Settled.'}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Opening balance</p>
          <p className="mt-1.5 text-2xl font-semibold tnum text-ink-900">
            {formatMoney(p.openingBalance)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-500">Entries</p>
          <p className="mt-1.5 text-2xl font-semibold tnum text-ink-900">
            {entries.data?.length ?? 0}
          </p>
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <h2 className="text-base font-semibold text-ink-900">Entries</h2>
        </div>
        {entries.isLoading ? (
          <LoadingState />
        ) : (entries.data ?? []).length === 0 ? (
          <EmptyState
            title="No entries yet"
            description="Entries appear here when a trip is completed against this customer, or when you record a payment."
          />
        ) : (
          <Table>
            <thead className="bg-ink-50">
              <tr>
                <Th>Date</Th>
                <Th>Type</Th>
                <Th>Mode</Th>
                <Th>Reference</Th>
                <Th>Note</Th>
                <Th className="text-right">Amount</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {(entries.data ?? []).map((e) => (
                <tr key={e.id}>
                  <Td className="tnum text-ink-600">{e.entryDate ?? '—'}</Td>
                  <Td>
                    <Badge tone={e.entryType === 'DEBIT' ? 'warning' : 'success'}>
                      {label.entryType(e.entryType)}
                    </Badge>
                  </Td>
                  <Td className="text-ink-600">
                    {e.mode ? label.paymentMode(e.mode) : '—'}
                  </Td>
                  <Td className="text-ink-600">
                    {e.tripId ? (
                      <Link to={`/trips/${e.tripId}`} className="text-brand-700 hover:underline">
                        Trip
                      </Link>
                    ) : (
                      (e.reference ?? '—')
                    )}
                  </Td>
                  <Td className="max-w-[14rem] truncate text-ink-600">{e.note || '—'}</Td>
                  <Td numeric className="font-medium">
                    {formatMoney(e.amount)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>

      {adding && (
        <LedgerEntryForm
          partyId={p.id}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            invalidate(p.id)
          }}
        />
      )}
    </div>
  )
}

function PartyForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [type, setType] = useState<PartyType>('CUSTOMER')
  const [gstNo, setGstNo] = useState('')
  const [openingBalance, setOpeningBalance] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('The name is required.')
      return
    }

    setBusy(true)
    try {
      await api.post('/parties', {
        name: name.trim(),
        phone: phone.trim() || null,
        type,
        gstNo: gstNo.trim() || null,
        openingBalance: rupeesToPaise(openingBalance) ?? 0,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the party.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Add a party"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Add party
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name" htmlFor="partyName" required>
          <Input
            id="partyName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ABC Logistics"
            required
          />
        </Field>

        <Field label="Type" htmlFor="partyType" required>
          <OptionSelect
            id="partyType"
            value={type}
            onChange={(v) => setType(v as PartyType)}
            options={PARTY_TYPE_OPTIONS}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" htmlFor="partyPhone">
            <Input
              id="partyPhone"
              type="tel"
              inputMode="tel"
              className="input tnum"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9822000011"
            />
          </Field>
          <Field label="GST number" htmlFor="gstNo">
            <Input
              id="gstNo"
              value={gstNo}
              onChange={(e) => setGstNo(e.target.value)}
              placeholder="27AAAAA1234A1Z5"
            />
          </Field>
        </div>

        <Field
          label="Opening balance"
          htmlFor="openingBalance"
          hint="What they already owed when you started. Zero for most customers."
        >
          <MoneyInput
            id="openingBalance"
            value={openingBalance}
            onChange={setOpeningBalance}
          />
        </Field>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}

function LedgerEntryForm({
  partyId,
  onClose,
  onSaved,
}: {
  partyId: string
  onClose: () => void
  onSaved: () => void
}) {
  const [entryType, setEntryType] = useState<EntryType>('CREDIT')
  const [amount, setAmount] = useState('')
  const [entryDate, setEntryDate] = useState(today())
  const [mode, setMode] = useState<PaymentMode>('CASH')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const paise = rupeesToPaise(amount)
    if (paise === null || paise <= 0) {
      setError('Enter the amount.')
      return
    }

    setBusy(true)
    try {
      await api.post(`/parties/${partyId}/entries`, {
        entryType,
        amount: paise,
        entryDate: entryDate || null,
        mode,
        reference: reference.trim() || null,
        note: note.trim() || null,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the entry.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title="Add a ledger entry"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Save entry
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Type" htmlFor="entryType" required>
          <OptionSelect
            id="entryType"
            value={entryType}
            onChange={(v) => setEntryType(v as EntryType)}
            options={ENTRY_TYPE_OPTIONS}
          />
        </Field>

        <Field label="Amount" htmlFor="entryAmount" required>
          <MoneyInput id="entryAmount" value={amount} onChange={setAmount} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" htmlFor="entryDate">
            <Input
              id="entryDate"
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </Field>
          <Field label="Paid by" htmlFor="entryMode">
            <OptionSelect
              id="entryMode"
              value={mode}
              onChange={(v) => setMode(v as PaymentMode)}
              options={PAYMENT_MODE_OPTIONS}
            />
          </Field>
        </div>

        <Field label="Reference" htmlFor="reference" hint="Receipt number, cheque number, UTR.">
          <Input
            id="reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="RCP-1042"
          />
        </Field>

        <Field label="Note" htmlFor="entryNote">
          <textarea
            id="entryNote"
            className="input min-h-[70px]"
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

function ReminderForm({
  party,
  onClose,
  onSaved,
}: {
  party: Party
  onClose: () => void
  onSaved: () => void
}) {
  const [amount, setAmount] = useState(
    party.currentBalance > 0 ? String(party.currentBalance / 100) : '',
  )
  const [dueDate, setDueDate] = useState(today())
  const [channel, setChannel] = useState('WHATSAPP')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const paise = rupeesToPaise(amount)
    if (paise === null || paise <= 0) {
      setError('Enter the amount to remind about.')
      return
    }

    // Validate date format if provided (YYYY-MM-DD)
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return setError('Invalid date format. Please use the date picker.')
    }

    setBusy(true)
    try {
      await api.post('/reminders', {
        partyId: party.id,
        amount: paise,
        dueDate: dueDate || null,
        channel,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the reminder.')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title={`Remind ${party.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={busy}>
            Create reminder
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Amount" htmlFor="reminderAmount" required>
          <MoneyInput id="reminderAmount" value={amount} onChange={setAmount} />
        </Field>

        <Field label="Due date" htmlFor="reminderDate">
          <Input
            id="reminderDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </Field>

        <Field label="Channel" htmlFor="reminderChannel">
          <OptionSelect
            id="reminderChannel"
            value={channel}
            onChange={setChannel}
            options={[
              { value: 'WHATSAPP', label: 'WhatsApp' },
              { value: 'SMS', label: 'SMS' },
              { value: 'PUSH', label: 'Push notification' },
            ]}
          />
        </Field>

        <p className="text-xs text-ink-500">
          The reminder is recorded but not sent — there is no notification service yet.
        </p>

        {error && <ErrorState message={error} />}
      </form>
    </Modal>
  )
}
