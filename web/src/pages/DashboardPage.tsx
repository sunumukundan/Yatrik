/**
 * The dashboard — role-based view.
 *
 * Each role sees what's relevant to their daily work:
 * - SUPER_ADMIN/ADMIN: Full overview (money, fleet, attention items, recent trips)
 * - FLEET_OWNER: Fleet-centric (vehicles, drivers, trips, maintenance, compliance)
 * - DRIVER: Personal trips, assigned vehicle, maintenance alerts
 * - ACCOUNTANT: Financials (receivables, payments, ledger, reports)
 */

import { Link } from 'react-router-dom'
import {
  ArrowRight,
  FileWarning,
  Receipt,
  Wallet,
  Wrench,
  Truck,
  Users,
  ClipboardList,
  BarChart3,
  CreditCard,
  CalendarClock,
  Building2,
  UserCog,
  TrendingUp,
  DollarSign,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import {
  useDueReminders,
  useExpiringVehicleDocuments,
  useFinancials,
  useFleetSummary,
  useFuelSpend,
  useOpenWorkOrders,
  useReceivables,
  useTrips,
  useUtilization,
  useVehicles,
  usePlatformDashboard,
  type PlatformDashboardMetrics,
} from '../lib/queries'
import { startOfMonth, today } from '../lib/api'
import { formatCompact, formatMoney, groupIndian } from '../lib/money'
import { label } from '../lib/labels'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionTitle,
  StatTile,
  Table,
  Td,
  Th,
  USER_ROLE_TONE,
  ORG_STATUS_TONE,
} from '../components/ui'
import type { UserRole } from '../lib/types'

export function DashboardPage() {
  const { session } = useAuth()
  const role = session?.role as UserRole
  const from = startOfMonth()
  const to = today()

  // Shared queries (always needed for tenant roles)
  const fleet = useFleetSummary()
  const financials = useFinancials(from, to)
  const receivables = useReceivables()
  const workOrders = useOpenWorkOrders()
  const expiringDocs = useExpiringVehicleDocuments(30)
  const dueReminders = useDueReminders(7)

  // Role-specific queries for tenant roles
  const utilization = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER'].includes(role) ? useUtilization(from, to) : { data: null, isLoading: false, error: null }
  const fuel = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(role) ? useFuelSpend(from, to) : { data: null, isLoading: false, error: null }

  // Platform dashboard is SUPER_ADMIN-only; other roles must not request it
  // (identity-service answers 401, which would trigger a session refresh/logout).
  const platformDashboard = usePlatformDashboard(role === 'SUPER_ADMIN')

  const loading = role === 'SUPER_ADMIN'
    ? platformDashboard.isLoading
    : (fleet.isLoading || financials.isLoading || utilization.isLoading || fuel.isLoading)

  const error = role === 'SUPER_ADMIN'
    ? platformDashboard.error
    : (fleet.error ?? financials.error ?? utilization.error ?? fuel.error)

  // Check if other services are available (not 404/connection refused)
  const fleetStatus = fleet.error && typeof fleet.error === 'object' && 'status' in fleet.error ? (fleet.error as { status: number }).status : null
  const financialsStatus = financials.error && typeof financials.error === 'object' && 'status' in financials.error ? (financials.error as { status: number }).status : null
  const servicesUnavailable = fleetStatus === 404 || financialsStatus === 404

  if (loading) return <LoadingState label="Loading your dashboard…" />
  if (error && !servicesUnavailable) {
    return (
      <div className="space-y-4">
        <PageHeader title="Dashboard" />
        <ErrorState message={String(error.message)} onRetry={() => fleet.refetch()} />
      </div>
    )
  }

  const fin = financials.data
  const util = utilization.data
  const summary = fleet.data
  const receivablesTotal = (receivables.data ?? []).reduce((sum, r) => sum + r.amountDue, 0)
  const fuelData = fuel.data
  const platformData = platformDashboard.data

  // Render role-specific dashboard
  switch (role) {
    case 'SUPER_ADMIN':
      return renderPlatformAdminDashboard(platformData)
    case 'ADMIN':
      return renderAdminDashboard(fin, util, summary, fuelData, receivablesTotal, receivables, workOrders, expiringDocs, dueReminders, from, to)
    case 'FLEET_OWNER':
      return renderFleetOwnerDashboard(fin, util, summary, fuelData, workOrders, expiringDocs, dueReminders, from, to)
    case 'DRIVER':
      return renderDriverDashboard(fin, summary, workOrders, expiringDocs, from, to)
    case 'ACCOUNTANT':
      return renderAccountantDashboard(fin, receivablesTotal, receivables, dueReminders, from, to)
    default:
      return renderAdminDashboard(fin, util, summary, fuelData, receivablesTotal, receivables, workOrders, expiringDocs, dueReminders, from, to)
  }
}

function renderPlatformAdminDashboard(platformData: PlatformDashboardMetrics | undefined) {
  if (!platformData) {
    return (
      <div className="space-y-6">
        <PageHeader title="Platform Dashboard" description="Platform-wide metrics" />
        <LoadingState label="Loading platform data…" />
      </div>
    )
  }

  // Defensive: licenseSeats, planDistribution, roleDistribution might be missing from response
  const licenseSeats = platformData.licenseSeats ?? {
    adminTotal: 0, adminUsed: 0, adminAvailable: 0,
    fleetOwnerTotal: 0, fleetOwnerUsed: 0, fleetOwnerAvailable: 0
  };
  const planDistribution = platformData.planDistribution ?? {};
  const roleDistribution = platformData.roleDistribution ?? {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Dashboard"
        description="Platform-wide overview across all organisations"
        actions={
          <Link to="/users" className="btn-secondary">
            Manage Users
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      {/* --- Platform overview stats --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile label="Total Organisations" value={platformData.totalOrganisations} sub={`${platformData.activeOrganisations} active, ${platformData.trialOrganisations} trial`} icon={<Building2 className="h-5 w-5" />} tone="info" />
        <StatTile label="Total Users" value={platformData.totalUsers} sub={`${platformData.activeUsers} active`} icon={<Users className="h-5 w-5" />} />
        <StatTile label="Admin Seats" value={`${licenseSeats.adminUsed} / ${licenseSeats.adminTotal}`} sub={`${licenseSeats.adminAvailable} available`} icon={<UserCog className="h-5 w-5" />} tone={licenseSeats.adminAvailable > 0 ? 'success' : 'warning'} />
        <StatTile label="Fleet Owner Seats" value={`${licenseSeats.fleetOwnerUsed} / ${licenseSeats.fleetOwnerTotal}`} sub={`${licenseSeats.fleetOwnerAvailable} available`} icon={<Truck className="h-5 w-5" />} tone={licenseSeats.fleetOwnerAvailable > 0 ? 'success' : 'warning'} />
        <StatTile label="Organisation Status" value={`${platformData.activeOrganisations + platformData.trialOrganisations + platformData.graceOrganisations} active`} sub={`${platformData.suspendedOrganisations} suspended`} icon={<TrendingUp className="h-5 w-5" />} />
      </section>

      {/* --- Plan distribution --- */}
      <section className="card p-4">
        <h2 className="mb-3 text-base font-semibold text-ink-900 flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-brand-600" />
          Subscription Plan Distribution
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(planDistribution).map(([plan, count]) => (
            <StatTile key={plan} label={plan} value={count} sub="organisations" tone="neutral" />
          ))}
          {Object.keys(planDistribution).length === 0 && (
            <p className="text-sm text-ink-500 col-span-full text-center py-4">No organisations yet</p>
          )}
        </div>
      </section>

      {/* --- Role distribution --- */}
      <section className="card p-4">
        <h2 className="mb-3 text-base font-semibold text-ink-900 flex items-center gap-2">
          <UserCog className="h-5 w-5 text-brand-600" />
          User Role Distribution
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Object.entries(roleDistribution).map(([role, count]) => (
            <StatTile key={role} label={role} value={count} sub="users" tone={USER_ROLE_TONE[role as keyof typeof USER_ROLE_TONE] ?? 'neutral'} />
          ))}
          {Object.keys(roleDistribution).length === 0 && (
            <p className="text-sm text-ink-500 col-span-full text-center py-4">No users yet</p>
          )}
        </div>
      </section>

      {/* --- Recent organisations --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <SectionTitle action={<Link to="/users" className="btn-ghost">All organisations <ArrowRight className="h-4 w-4" /></Link>}>Recent Organisations</SectionTitle>
        </div>
        <Table>
          <thead className="bg-ink-50">
            <tr>
              <Th>Organisation</Th>
              <Th>Status</Th>
              <Th>Plan</Th>
              <Th>Users</Th>
              <Th>Admin Seats</Th>
              <Th>Created</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {((platformData.recentOrganisations ?? []) as Array<{id: string; name: string; status: string; plan: string; createdAt: string}>).slice(0, 5).map((org) => (
              <tr key={org.id} className="hover:bg-ink-50">
                <Td className="font-medium">{org.name}</Td>
                <Td>
                  <Badge tone={ORG_STATUS_TONE[org.status as keyof typeof ORG_STATUS_TONE] ?? 'neutral'}>
                    {org.status}
                  </Badge>
                </Td>
                <Td className="text-ink-600">{org.plan}</Td>
                <Td className="tnum text-ink-600">—</Td>
                <Td className="tnum text-ink-600">
                  {org.status === 'ACTIVE' ? '✓' : '—'} / {org.status === 'ACTIVE' ? '✓' : '—'}
                </Td>
                <Td className="tnum text-ink-500 text-xs">{prettyDate(org.createdAt)}</Td>
              </tr>
            ))}
            {(platformData.recentOrganisations ?? []).length === 0 && (
              <tr>
                <Td colSpan={6} className="py-8 text-center text-ink-500">
                  No organisations registered yet
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
      </section>

      {/* --- Quick actions --- */}
      <section className="card p-4">
        <h2 className="mb-3 text-base font-semibold text-ink-900">Quick Actions</h2>
        <div className="flex flex-wrap gap-2">
          <Link to="/users" className="btn-primary">
            <UserCog className="h-4 w-4" aria-hidden />
            <span className="ml-1">Manage Users</span>
          </Link>
          <Link to="/reports" className="btn-secondary">
            <BarChart3 className="h-4 w-4" aria-hidden />
            <span className="ml-1">Platform Reports</span>
          </Link>
        </div>
      </section>
    </div>
  )
}

function renderAdminDashboard(
  fin: any,
  util: any,
  summary: any,
  fuelData: any,
  receivablesTotal: number,
  receivables: any,
  workOrders: any,
  expiringDocs: any,
  dueReminders: any,
  from: string,
  to: string
) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`${prettyDate(from)} – ${prettyDate(to)}`}
        actions={
          <Link to="/reports" className="btn-secondary">
            Full reports
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      {/* --- the money --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Freight earned" value={formatCompact(fin?.totalFreight)} sub={`${groupIndian((fin?.totalFreight ?? 0) / 100)} rupees`} tone="info" />
        <StatTile label="Trip expenses" value={formatCompact(fin?.totalTripExpenses)} sub="Fuel, tolls, batta" />
        <StatTile label="Profit" value={formatCompact(fin?.totalProfit)} sub={`${fin?.marginPercent ?? 0}% margin on freight`} tone={(fin?.totalProfit ?? 0) >= 0 ? 'success' : 'danger'} />
        <StatTile label="Outstanding receivables" value={formatCompact(receivablesTotal)} sub={`${receivables.data?.length ?? 0} ${receivables.data?.length === 1 ? 'customer' : 'customers'} owe you`} tone={receivablesTotal > 0 ? 'warning' : 'neutral'} />
      </section>

      {/* --- the fleet --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Vehicles on the road" value={`${summary?.activeVehicles ?? 0} / ${summary?.totalVehicles ?? 0}`} sub={`${summary?.idleVehicles ?? 0} idle, ${summary?.inServiceVehicles ?? 0} off the road`} />
        <StatTile label="Utilisation" value={`${util?.utilizationPercent ?? 0}%`} sub={`${util?.tripsRun ?? 0} trips, ${util?.completedTrips ?? 0} completed`} tone="info" />
        <StatTile label="Drivers available" value={`${summary?.availableDrivers ?? 0} / ${summary?.totalDrivers ?? 0}`} sub={`${summary?.driversOnTrip ?? 0} on a trip right now`} />
        <StatTile label="Fuel cost per km" value={fuelData?.costPerKm ? `₹${fuelData.costPerKm}` : '—'} sub={`${fuelData?.tripsCount ?? 0} trips, ${fuelData?.totalDistanceKm ?? 0} km`} />
      </section>

      {/* --- what needs attention --- */}
      <section className="grid gap-4 lg:grid-cols-2">
        <AttentionCard title="Work orders" icon={<Wrench className="h-4 w-4" />} count={workOrders.data?.length ?? 0} emptyText="No open work orders. Everything is running." link="/maintenance" linkText="Open maintenance">
          {(workOrders.data ?? []).slice(0, 4).map((wo: any) => (
            <li key={wo.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{wo.description}</p>
                <p className="text-xs text-ink-500">{label.maintenanceType(wo.type)}{wo.garageName ? ` · ${wo.garageName}` : ''}</p>
              </div>
              <Badge tone="danger">{label.workOrderStatus(wo.status)}</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Documents expiring" icon={<FileWarning className="h-4 w-4" />} count={expiringDocs.data?.length ?? 0} emptyText="All vehicle documents are valid." link="/compliance" linkText="Open compliance">
          {(expiringDocs.data ?? []).slice(0, 4).map((doc: any) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{label.docType(doc.docType)}</p>
                <p className="text-xs text-ink-500">{doc.docNo ? `${doc.docNo} · ` : ''}Expires {prettyDate(doc.expiryDate)}</p>
              </div>
              <Badge tone="warning">{daysUntil(doc.expiryDate)}d</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Payments due" icon={<Receipt className="h-4 w-4" />} count={dueReminders.data?.length ?? 0} emptyText="No payments due this week." link="/ledger" linkText="Open ledger">
          {(dueReminders.data ?? []).slice(0, 4).map((r: any) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{formatMoney(r.amount)}</p>
                <p className="text-xs text-ink-500">Due {prettyDate(r.dueDate)}</p>
              </div>
              <Badge tone="warning">{label.reminderStatus(r.status)}</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Who owes you" icon={<Wallet className="h-4 w-4" />} count={receivables.data?.length ?? 0} emptyText="Nothing outstanding. Every customer has paid." link="/ledger" linkText="Open ledger">
          {(receivables.data ?? []).slice(0, 4).map((r: any) => (
            <li key={r.partyId} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{r.partyName}</p>
                <p className="text-xs text-ink-500">{label.partyType(r.partyType)}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold tnum text-ink-900">{formatMoney(r.amountDue)}</span>
            </li>
          ))}
        </AttentionCard>
      </section>

      {/* --- recent trips --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <SectionTitle action={<Link to="/trips" className="btn-ghost">All trips <ArrowRight className="h-4 w-4" /></Link>}>Recent trips</SectionTitle>
        </div>
        <RecentTrips />
      </section>
    </div>
  )
}

function renderFleetOwnerDashboard(
  fin: any,
  util: any,
  summary: any,
  fuelData: any,
  workOrders: any,
  expiringDocs: any,
  dueReminders: any,
  from: string,
  to: string
) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Fleet Dashboard"
        description={`${prettyDate(from)} – ${prettyDate(to)}`}
        actions={
          <Link to="/vehicles" className="btn-secondary">
            Manage fleet
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* --- fleet health --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Active vehicles" value={`${summary?.activeVehicles ?? 0} / ${summary?.totalVehicles ?? 0}`} sub={`${summary?.idleVehicles ?? 0} idle, ${summary?.inServiceVehicles ?? 0} off the road`} icon={<Truck className="h-5 w-5" />} />
        <StatTile label="Drivers available" value={`${summary?.availableDrivers ?? 0} / ${summary?.totalDrivers ?? 0}`} sub={`${summary?.driversOnTrip ?? 0} on a trip right now`} icon={<Users className="h-5 w-5" />} />
        <StatTile label="Utilisation" value={`${util?.utilizationPercent ?? 0}%`} sub={`${util?.tripsRun ?? 0} trips, ${util?.completedTrips ?? 0} completed`} tone="info" icon={<BarChart3 className="h-5 w-5" />} />
        <StatTile label="Open work orders" value={workOrders.data?.length ?? 0} sub={`${(workOrders.data ?? []).filter((w: any) => w.status === 'PENDING').length} pending`} icon={<Wrench className="h-5 w-5" />} />
      </section>

      {/* --- money summary --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Freight earned" value={formatCompact(fin?.totalFreight)} sub={`${groupIndian((fin?.totalFreight ?? 0) / 100)} rupees`} tone="info" />
        <StatTile label="Trip expenses" value={formatCompact(fin?.totalTripExpenses)} sub="Fuel, tolls, batta" />
        <StatTile label="Profit" value={formatCompact(fin?.totalProfit)} sub={`${fin?.marginPercent ?? 0}% margin`} tone={(fin?.totalProfit ?? 0) >= 0 ? 'success' : 'danger'} />
        <StatTile label="Fuel cost/km" value={fuelData?.costPerKm ? `₹${fuelData.costPerKm}` : '—'} sub={`${fuelData?.tripsCount ?? 0} trips, ${fuelData?.totalDistanceKm ?? 0} km`} />
      </section>

      {/* --- attention items --- */}
      <section className="grid gap-4 lg:grid-cols-2">
        <AttentionCard title="Maintenance needed" icon={<Wrench className="h-4 w-4" />} count={workOrders.data?.length ?? 0} emptyText="No open work orders. Fleet is healthy." link="/maintenance" linkText="Open maintenance">
          {(workOrders.data ?? []).slice(0, 4).map((wo: any) => (
            <li key={wo.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{wo.description}</p>
                <p className="text-xs text-ink-500">{label.maintenanceType(wo.type)} · {wo.vehicleRegNo ?? 'Vehicle'}</p>
              </div>
              <Badge tone={wo.status === 'PENDING' ? 'warning' : 'danger'}>{label.workOrderStatus(wo.status)}</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Documents expiring" icon={<FileWarning className="h-4 w-4" />} count={expiringDocs.data?.length ?? 0} emptyText="All vehicle documents are valid." link="/compliance" linkText="Open compliance">
          {(expiringDocs.data ?? []).slice(0, 4).map((doc: any) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{label.docType(doc.docType)}</p>
                <p className="text-xs text-ink-500">{doc.docNo ? `${doc.docNo} · ` : ''}{doc.vehicleRegNo ?? 'Vehicle'} · Expires {prettyDate(doc.expiryDate)}</p>
              </div>
              <Badge tone="warning">{daysUntil(doc.expiryDate)}d</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Upcoming trips" icon={<ClipboardList className="h-4 w-4" />} count={0} emptyText="No trips scheduled." link="/trips" linkText="View trips">
          <p className="text-sm text-ink-500">Trip scheduling view coming soon.</p>
        </AttentionCard>

        <AttentionCard title="Payments due" icon={<CreditCard className="h-4 w-4" />} count={dueReminders.data?.length ?? 0} emptyText="No payments due this week." link="/ledger" linkText="Open ledger">
          {(dueReminders.data ?? []).slice(0, 4).map((r: any) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{formatMoney(r.amount)}</p>
                <p className="text-xs text-ink-500">Due {prettyDate(r.dueDate)}</p>
              </div>
              <Badge tone="warning">{label.reminderStatus(r.status)}</Badge>
            </li>
          ))}
        </AttentionCard>
      </section>

      {/* --- recent trips --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <SectionTitle action={<Link to="/trips" className="btn-ghost">All trips <ArrowRight className="h-4 w-4" /></Link>}>Recent trips</SectionTitle>
        </div>
        <RecentTrips />
      </section>
    </div>
  )
}

function renderDriverDashboard(
  fin: any,
  summary: any,
  workOrders: any,
  expiringDocs: any,
  from: string,
  to: string
) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="My Dashboard"
        description={`${prettyDate(from)} – ${prettyDate(to)}`}
      />

      {/* --- my stats --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="My trips this month" value={fin?.tripsCount ?? 0} sub="Total trips this period" icon={<ClipboardList className="h-5 w-5" />} />
        <StatTile label="My earnings" value={formatCompact(fin?.totalFreight)} sub="Freight from my trips" tone="info" />
        <StatTile label="My expenses" value={formatCompact(fin?.totalTripExpenses)} sub="Fuel, tolls, batta" />
        <StatTile label="Vehicle status" value={summary?.activeVehicles ? 'Active' : 'Off road'} sub={summary?.activeVehicles ? 'Ready for trips' : 'Check with admin'} />
      </section>

      {/* --- attention items --- */}
      <section className="grid gap-4 lg:grid-cols-2">
        <AttentionCard title="My upcoming maintenance" icon={<Wrench className="h-4 w-4" />} count={workOrders.data?.length ?? 0} emptyText="No maintenance scheduled for your vehicle." link="/maintenance" linkText="View maintenance">
          {(workOrders.data ?? []).slice(0, 4).map((wo: any) => (
            <li key={wo.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{wo.description}</p>
                <p className="text-xs text-ink-500">{label.maintenanceType(wo.type)}</p>
              </div>
              <Badge tone={wo.status === 'PENDING' ? 'warning' : 'danger'}>{label.workOrderStatus(wo.status)}</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Document renewals" icon={<FileWarning className="h-4 w-4" />} count={expiringDocs.data?.length ?? 0} emptyText="Your documents are up to date." link="/compliance" linkText="View compliance">
          {(expiringDocs.data ?? []).slice(0, 4).map((doc: any) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{label.docType(doc.docType)}</p>
                <p className="text-xs text-ink-500">Expires {prettyDate(doc.expiryDate)}</p>
              </div>
              <Badge tone="warning">{daysUntil(doc.expiryDate)}d</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="My trips" icon={<CalendarClock className="h-4 w-4" />} count={0} emptyText="No trips assigned." link="/trips" linkText="View trips">
          <p className="text-sm text-ink-500">Your assigned trips will appear here.</p>
        </AttentionCard>

        <AttentionCard title="Quick actions" icon={<ClipboardList className="h-4 w-4" />} count={0} emptyText="" link="/trips" linkText="Start a trip">
          <div className="flex gap-2 flex-wrap">
            <Link to="/trips/new" className="btn-primary"><span>New trip</span></Link>
            <Link to="/maintenance" className="btn-secondary"><Wrench className="h-4 w-4" /><span className="ml-1">Log issue</span></Link>
          </div>
        </AttentionCard>
      </section>

      {/* --- recent trips --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <SectionTitle action={<Link to="/trips" className="btn-ghost">All trips <ArrowRight className="h-4 w-4" /></Link>}>My recent trips</SectionTitle>
        </div>
        <RecentTrips />
      </section>
    </div>
  )
}

function renderAccountantDashboard(
  fin: any,
  receivablesTotal: number,
  receivables: any,
  dueReminders: any,
  from: string,
  to: string
) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Dashboard"
        description={`${prettyDate(from)} – ${prettyDate(to)}`}
        actions={
          <Link to="/reports" className="btn-secondary">
            Full reports
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* --- key financials --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Total revenue" value={formatCompact(fin?.totalFreight)} sub={`${groupIndian((fin?.totalFreight ?? 0) / 100)} rupees`} tone="info" icon={<Wallet className="h-5 w-5" />} />
        <StatTile label="Total expenses" value={formatCompact(fin?.totalTripExpenses)} sub="Fuel, tolls, batta" icon={<CreditCard className="h-5 w-5" />} />
        <StatTile label="Net profit" value={formatCompact(fin?.totalProfit)} sub={`${fin?.marginPercent ?? 0}% margin`} tone={(fin?.totalProfit ?? 0) >= 0 ? 'success' : 'danger'} icon={<BarChart3 className="h-5 w-5" />} />
        <StatTile label="Outstanding receivables" value={formatCompact(receivablesTotal)} sub={`${receivables.data?.length ?? 0} customers`} tone={receivablesTotal > 0 ? 'warning' : 'neutral'} icon={<Receipt className="h-5 w-5" />} />
      </section>

      {/* --- attention items --- */}
      <section className="grid gap-4 lg:grid-cols-2">
        <AttentionCard title="Payments due this week" icon={<Receipt className="h-4 w-4" />} count={dueReminders.data?.length ?? 0} emptyText="No payments due this week." link="/ledger" linkText="Open ledger">
          {(dueReminders.data ?? []).slice(0, 4).map((r: any) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{formatMoney(r.amount)}</p>
                <p className="text-xs text-ink-500">Due {prettyDate(r.dueDate)}</p>
              </div>
              <Badge tone="warning">{label.reminderStatus(r.status)}</Badge>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Who owes you" icon={<Wallet className="h-4 w-4" />} count={receivables.data?.length ?? 0} emptyText="Nothing outstanding." link="/ledger" linkText="Open ledger">
          {(receivables.data ?? []).slice(0, 4).map((r: any) => (
            <li key={r.partyId} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-800">{r.partyName}</p>
                <p className="text-xs text-ink-500">{label.partyType(r.partyType)}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold tnum text-ink-900">{formatMoney(r.amountDue)}</span>
            </li>
          ))}
        </AttentionCard>

        <AttentionCard title="Trip expenses summary" icon={<CreditCard className="h-4 w-4" />} count={0} emptyText="No expense data." link="/reports" linkText="View expense report">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Fuel</span><span className="font-medium">{formatMoney(fin?.fuelExpenses ?? 0)}</span></div>
            <div className="flex justify-between"><span>Tolls</span><span className="font-medium">{formatMoney(fin?.tollExpenses ?? 0)}</span></div>
            <div className="flex justify-between"><span>Batta</span><span className="font-medium">{formatMoney(fin?.battaExpenses ?? 0)}</span></div>
            <div className="flex justify-between"><span>Other</span><span className="font-medium">{formatMoney(fin?.otherExpenses ?? 0)}</span></div>
          </div>
        </AttentionCard>

        <AttentionCard title="Quick actions" icon={<ClipboardList className="h-4 w-4" />} count={0} emptyText="" link="/ledger" linkText="Record payment">
          <div className="flex gap-2 flex-wrap">
            <Link to="/ledger" className="btn-primary"><span>Record payment</span></Link>
            <Link to="/reports" className="btn-secondary"><BarChart3 className="h-4 w-4" /><span className="ml-1">Reports</span></Link>
          </div>
        </AttentionCard>
      </section>

      {/* --- recent trips --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <SectionTitle action={<Link to="/trips" className="btn-ghost">All trips <ArrowRight className="h-4 w-4" /></Link>}>Recent trips</SectionTitle>
        </div>
        <RecentTrips />
      </section>
    </div>
  )
}

function AttentionCard({
  title,
  icon,
  count,
  emptyText,
  link,
  linkText,
  children,
}: {
  title: string
  icon: React.ReactNode
  count: number
  emptyText: string
  link: string
  linkText: string
  children: React.ReactNode
}) {
  return (
    <div className="card p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
          {icon}
          {title}
        </h2>
        {count > 0 && (
          <Badge tone={count > 0 ? 'warning' : 'neutral'}>
            {count} {count === 1 ? 'item' : 'items'}
          </Badge>
        )}
      </div>

      {count === 0 ? (
        <p className="py-4 text-sm text-ink-500">{emptyText}</p>
      ) : (
        <>
          <ul className="divide-y divide-ink-100">{children}</ul>
          <Link to={link} className="btn-ghost mt-2 w-full">
            {linkText}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </>
      )}
    </div>
  )
}

/** The last few trips, straight from the trips list. */
function RecentTrips() {
  const trips = useTrips()
  const vehicles = useVehicles()

  if (trips.isLoading) return <LoadingState />
  if (trips.error) return <div className="p-4"><ErrorState message={trips.error.message} /></div>

  const rows = (trips.data ?? []).slice(0, 6)
  if (rows.length === 0) {
    return (
      <EmptyState
        title="No trips yet"
        description="Record your first trip to start tracking freight, expenses and profit."
        action={
          <Link to="/trips" className="btn-primary">
            Add a trip
          </Link>
        }
      />
    )
  }

  const regOf = (id: string) =>
    vehicles.data?.find((v) => v.id === id)?.regNo ?? '—'

  return (
    <Table>
      <thead className="bg-ink-50">
        <tr>
          <Th>Route</Th>
          <Th>Vehicle</Th>
          <Th>Status</Th>
          <Th className="text-right">Freight</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-ink-100">
        {rows.map((t) => (
          <tr key={t.id}>
            <Td>
              <Link to={`/trips/${t.id}`} className="font-medium text-brand-700 hover:underline">
                {t.origin} → {t.destination}
              </Link>
            </Td>
            <Td>{regOf(t.vehicleId)}</Td>
            <Td>
              <Badge tone={TRIP_TONE[t.status] ?? 'neutral'}>{label.tripStatus(t.status)}</Badge>
            </Td>
            <Td numeric>{formatMoney(t.freightAmount)}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

const TRIP_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  PLANNED: 'neutral',
  RUNNING: 'info',
  COMPLETED: 'success',
  CANCELLED: 'danger',
}

/** "12 Jan 2026" — or a dash when the date is missing. */
export function prettyDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Whole days until a date; negative when it has passed. */
function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null
  const target = new Date(iso)
  if (Number.isNaN(target.getTime())) return null
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86_400_000)
}
