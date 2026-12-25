/**
 * The reports screen.
 *
 * One date filter at the top scopes every chart below it — never a filter per
 * chart. The charts are:
 *
 *  - **Freight, expenses and profit per trip** — a column chart, because the
 *    question is "how did each trip do", which is magnitude by identity.
 *  - **Receivables by customer** — a horizontal bar chart, because the party names
 *    are long and the ranking matters.
 *
 * Each chart is backed by a table view, so every value is reachable without
 * hovering and without relying on colour.
 */

import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CalendarRange, Table2, BarChart3 } from 'lucide-react'
import { startOfMonth, today } from '../lib/api'
import {
  useFinancials,
  useFuelSpend,
  useReceivables,
  useTripSummary,
  useUtilization,
} from '../lib/queries'
import { formatCompact, formatMoney, groupIndian } from '../lib/money'
import {
  BAR_GAP,
  MAX_BAR_SIZE,
  SERIES,
  axisProps,
  gridProps,
  tooltipStyle,
} from '../lib/charts'
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatTile,
  Table,
  Td,
  Th,
} from '../components/ui'

const PRESETS = [
  { label: 'This month', get: () => ({ from: startOfMonth(), to: today() }) },
  {
    label: 'Last 30 days',
    get: () => {
      const to = new Date()
      const from = new Date()
      from.setDate(from.getDate() - 30)
      return { from: iso(from), to: iso(to) }
    },
  },
  {
    label: 'This year',
    get: () => ({ from: `${new Date().getFullYear()}-01-01`, to: today() }),
  },
]

export function ReportsPage() {
  const [from, setFrom] = useState(startOfMonth())
  const [to, setTo] = useState(today())

  const trips = useTripSummary(from, to)
  const financials = useFinancials(from, to)
  const utilization = useUtilization(from, to)
  const fuel = useFuelSpend(from, to)
  const receivables = useReceivables()

  const loading = trips.isLoading || financials.isLoading
  const error = trips.error ?? financials.error

  /** One row per trip, with the short route as the label. */
  const tripRows = useMemo(() => {
    return (trips.data ?? [])
      .filter((t) => t.freightAmount > 0 || t.totalExpenses > 0)
      .map((t) => ({
        tripId: t.tripId,
        route: `${t.startDate ?? ''} · ${t.profit}`,
        freight: t.freightAmount / 100,
        expenses: t.totalExpenses / 100,
        profit: t.profit / 100,
        raw: t,
      }))
      .sort((a, b) => (a.raw.startDate ?? '').localeCompare(b.raw.startDate ?? ''))
      .slice(0, 40)
  }, [trips.data])

  const receivableRows = useMemo(
    () =>
      (receivables.data ?? [])
        .slice()
        .sort((a, b) => b.amountDue - a.amountDue)
        .slice(0, 12)
        .map((r) => ({
          name: r.partyName,
          amount: r.amountDue / 100,
        })),
    [receivables.data],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="How the fleet performed over a period"
      />

      {/* One filter row, scoping every chart below it. */}
      <div className="card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="from" className="label">
                From
              </label>
              <input
                id="from"
                type="date"
                className="input"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="to" className="label">
                To
              </label>
              <input
                id="to"
                type="date"
                className="input"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  const range = p.get()
                  setFrom(range.from)
                  setTo(range.to)
                }}
                className="btn-secondary"
              >
                <CalendarRange className="h-4 w-4" aria-hidden />
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Validate date formats */}
      <div className="hidden" aria-live="polite">
        {from && !/^\d{4}-\d{2}-\d{2}$/.test(from) && 'Invalid from date format'}
        {to && !/^\d{4}-\d{2}-\d{2}$/.test(to) && 'Invalid to date format'}
      </div>

      {loading ? (
        <LoadingState label="Building the reports…" />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => trips.refetch()} />
      ) : (
        <>
          {/* --- headline --- */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="Freight"
              value={formatCompact(financials.data?.totalFreight)}
              sub="What the business earned"
              tone="info"
            />
            <StatTile
              label="Expenses"
              value={formatCompact(financials.data?.totalTripExpenses)}
              sub="Across all trips"
            />
            <StatTile
              label="Profit"
              value={formatCompact(financials.data?.totalProfit)}
              sub={`${financials.data?.marginPercent ?? 0}% margin`}
              tone={(financials.data?.totalProfit ?? 0) >= 0 ? 'success' : 'danger'}
            />
            <StatTile
              label="Receivables"
              value={formatCompact(financials.data?.outstandingReceivables)}
              sub="Owed right now, across all time"
              tone={(financials.data?.outstandingReceivables ?? 0) > 0 ? 'warning' : 'neutral'}
            />
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="Utilisation"
              value={`${utilization.data?.utilizationPercent ?? 0}%`}
              sub={`${utilization.data?.tripsRun ?? 0} trips in the period`}
              tone="info"
            />
            <StatTile
              label="Vehicles on the road"
              value={`${utilization.data?.vehiclesInService ?? 0} / ${utilization.data?.totalVehicles ?? 0}`}
              sub={`${utilization.data?.vehiclesOffRoad ?? 0} off the road`}
            />
            <StatTile
              label="Distance covered"
              value={`${utilization.data?.totalDistanceKm ?? 0} km`}
              sub={`${utilization.data?.averageDistancePerTripKm ?? 0} km per trip`}
            />
            <StatTile
              label="Fuel cost per km"
              value={fuel.data?.costPerKm ? `₹${fuel.data.costPerKm}` : '—'}
              sub={`${fuel.data?.tripsCount ?? 0} trips measured`}
            />
          </section>

          {/* --- per trip --- */}
          <TripChart rows={tripRows} />

          {/* --- receivables --- */}
          <ReceivablesChart rows={receivableRows} />
        </>
      )}
    </div>
  )
}

/**
 * Freight, expenses and profit per trip.
 *
 * Three series, so a legend is always present, and the values are also in the
 * table view underneath — the aqua slot sits below 3:1 against white, so the labels
 * and the table are the relief, not optional extras.
 */
function TripChart({
  rows,
}: {
  rows: {
    tripId: string
    route: string
    freight: number
    expenses: number
    profit: number
    raw: { startDate: string | null; freightAmount: number; totalExpenses: number; profit: number }
  }[]
}) {
  const [showTable, setShowTable] = useState(false)

  if (rows.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title="No trips in this period"
          description="Widen the date range, or record a trip to see the figures here."
        />
      </section>
    )
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-4 py-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <BarChart3 className="h-4 w-4" aria-hidden />
            Per trip
          </h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Freight earned against what the trip cost, in rupees.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="btn-secondary"
        >
          {showTable ? (
            <>
              <BarChart3 className="h-4 w-4" aria-hidden />
              Chart
            </>
          ) : (
            <>
              <Table2 className="h-4 w-4" aria-hidden />
              Table
            </>
          )}
        </button>
      </div>

      {/* The legend is always present for more than one series. */}
      <div className="flex flex-wrap gap-4 px-4 pt-4">
        <LegendKey color={SERIES.freight} label="Freight" />
        <LegendKey color={SERIES.expenses} label="Expenses" />
        <LegendKey color={SERIES.profit} label="Profit" />
      </div>

      {showTable ? (
        <TripTable rows={rows} />
      ) : (
        <div className="px-2 pb-4 pt-4">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={rows} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
              <CartesianGrid {...gridProps} />
              <XAxis
                dataKey="route"
                {...axisProps}
                tickFormatter={(value: any) => value.split(' · ')[0]}
                interval="preserveStartEnd"
              />
              <YAxis {...axisProps} tickFormatter={(v: number) => compactRupees(v)} width={64} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: number, name: string) => [
                  `₹${groupIndian(value)}`,
                  name.charAt(0).toUpperCase() + name.slice(1),
                ]}
              />
              <Bar
                dataKey="freight"
                fill={SERIES.freight}
                radius={[4, 4, 0, 0]}
                maxBarSize={MAX_BAR_SIZE}
              />
              <Bar
                dataKey="expenses"
                fill={SERIES.expenses}
                radius={[4, 4, 0, 0]}
                maxBarSize={MAX_BAR_SIZE}
              />
              <Bar
                dataKey="profit"
                fill={SERIES.profit}
                radius={[4, 4, 0, 0]}
                maxBarSize={MAX_BAR_SIZE}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

function TripTable({
  rows,
}: {
  rows: {
    tripId: string
    raw: { startDate: string | null; freightAmount: number; totalExpenses: number; profit: number }
  }[]
}) {
  return (
    <Table>
      <thead className="bg-ink-50">
        <tr>
          <Th>Date</Th>
          <Th className="text-right">Freight</Th>
          <Th className="text-right">Expenses</Th>
          <Th className="text-right">Profit</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-ink-100">
        {rows.map((r) => (
          <tr key={r.tripId}>
            <Td className="tnum">{r.raw.startDate ?? '—'}</Td>
            <Td numeric>{formatMoney(r.raw.freightAmount)}</Td>
            <Td numeric>{formatMoney(r.raw.totalExpenses)}</Td>
            <Td
              numeric
              className={`font-medium ${
                r.raw.profit >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {formatMoney(r.raw.profit)}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

/**
 * Receivables by customer.
 *
 * One series, so one colour for every bar — colouring by size would double-encode
 * the bar length and burn the only free channel. The customer name rides the bar
 * as the axis label.
 */
function ReceivablesChart({
  rows,
}: {
  rows: { name: string; amount: number }[]
}) {
  const [showTable, setShowTable] = useState(false)

  if (rows.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title="Nothing outstanding"
          description="Every customer has paid what they owed."
        />
      </section>
    )
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-ink-900">Who owes you</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Outstanding balance per customer, in rupees.
          </p>
        </div>
        <button type="button" onClick={() => setShowTable((v) => !v)} className="btn-secondary">
          {showTable ? (
            <>
              <BarChart3 className="h-4 w-4" aria-hidden />
              Chart
            </>
          ) : (
            <>
              <Table2 className="h-4 w-4" aria-hidden />
              Table
            </>
          )}
        </button>
      </div>

      {showTable ? (
        <Table>
          <thead className="bg-ink-50">
            <tr>
              <Th>Customer</Th>
              <Th className="text-right">Outstanding</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.map((r) => (
              <tr key={r.name}>
                <Td>{r.name}</Td>
                <Td numeric className="font-medium">
                  ₹{groupIndian(r.amount)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <div className="px-2 pb-4 pt-4">
          <ResponsiveContainer width="100%" height={Math.max(220, rows.length * 36)}>
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 8, right: 32, left: 8, bottom: 8 }}
              barCategoryGap={BAR_GAP}
            >
              <CartesianGrid {...gridProps} horizontal={false} vertical />
              <XAxis type="number" {...axisProps} tickFormatter={(v: number) => compactRupees(v)} />
              <YAxis
                type="category"
                dataKey="name"
                {...axisProps}
                width={140}
                tickFormatter={(v: string) => (v.length > 20 ? `${v.slice(0, 19)}…` : v)}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: number, _name: string, _item: any, _index: number, _payload: any) => {
  if (!Number.isFinite(value)) {
    return ['₹0', 'Outstanding'];
  }
  return [`₹${groupIndian(value)}`, 'Outstanding'];
}}
              />
              <Bar dataKey="amount" radius={[0, 4, 4, 0]} maxBarSize={MAX_BAR_SIZE}>
                {rows.map((r) => (
                  <Cell key={r.name} fill={SERIES.freight} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

/** A legend entry: a coloured mark beside ink-coloured text. */
function LegendKey({ color, label: text }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-2 text-sm text-ink-700">
      <span
        aria-hidden
        className="h-3 w-3 shrink-0 rounded-sm"
        style={{ backgroundColor: color }}
      />
      {text}
    </span>
  )
}

/** Compact rupee axis ticks: 0 / 50K / 1L / 1.5L. */
function compactRupees(value: number): string {
  if (value >= 1_00_000) return `${trim(value / 1_00_000)}L`
  if (value >= 1_000) return `${trim(value / 1_000)}K`
  return String(value)
}

function trim(n: number): string {
  return n.toFixed(n < 10 ? 1 : 0).replace(/\.0$/, '')
}

/** ISO date for a Date object. */
function iso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
