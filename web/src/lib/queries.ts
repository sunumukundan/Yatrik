/**
 * The data layer.
 *
 * Every screen reads through React Query, so a list that is fetched twice is fetched
 * once, and a screen that comes back after an edit shows the edit.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type {
  Driver,
  DriverDocument,
  FleetSummary,
  FinancialReport,
  FuelSpendReport,
  LedgerEntry,
  MaintenanceRecord,
  OrgStatus,
  OrganisationCreate,
  OrganisationUpdate,
  OrganisationWhiteLabel,
  Party,
  PaymentReminder,
  ReceivableRow,
  SubscriptionPlan,
  Trip,
  TripDriverCash,
  TripExpense,
  TripProfit,
  TripSummaryRow,
  User,
  UtilizationReport,
  Vehicle,
  VehicleDocument,
  VehicleExpense,
  WorkOrder,
} from './types'

/** Query keys, in one place so an invalidation cannot drift from its key. */
export const qk = {
  fleetSummary: ['fleet', 'summary'] as const,
  vehicles: ['vehicles'] as const,
  vehicle: (id: string) => ['vehicles', id] as const,
  vehicleDocuments: (id: string) => ['vehicles', id, 'documents'] as const,
  vehicleExpenses: (id: string) => ['vehicles', id, 'expenses'] as const,
  drivers: ['drivers'] as const,
  driver: (id: string) => ['drivers', id] as const,
  trips: ['trips'] as const,
  trip: (id: string) => ['trips', id] as const,
  tripExpenses: (id: string) => ['trips', id, 'expenses'] as const,
  tripProfit: (id: string) => ['trips', id, 'profit'] as const,
  tripDriverCash: (id: string) => ['trips', id, 'driver-cash'] as const,
  tripSummary: (from: string, to: string) => ['trips', 'summary', from, to] as const,
  parties: ['parties'] as const,
  party: (id: string) => ['parties', id] as const,
  partyEntries: (id: string) => ['parties', id, 'entries'] as const,
  reminders: ['reminders'] as const,
  maintenance: ['maintenance'] as const,
  workOrdersOpen: ['work-orders', 'open'] as const,
  vehicleMaintenance: (id: string) => ['vehicles', id, 'maintenance'] as const,
  vehicleWorkOrders: (id: string) => ['vehicles', id, 'work-orders'] as const,
  expiringVehicleDocs: (days: number) => ['compliance', 'vehicle-docs', 'expiring', days] as const,
  expiredVehicleDocs: ['compliance', 'vehicle-docs', 'expired'] as const,
  expiringDriverDocs: (days: number) => ['compliance', 'driver-docs', 'expiring', days] as const,
  expiredDriverDocs: ['compliance', 'driver-docs', 'expired'] as const,
  users: ['users'] as const,
  user: (id: string) => ['users', id] as const,
  utilization: (from: string, to: string) => ['reports', 'utilization', from, to] as const,
  financials: (from: string, to: string) => ['reports', 'financials', from, to] as const,
  fuelSpend: (from: string, to: string) => ['reports', 'fuel-spend', from, to] as const,
  receivables: ['reports', 'receivables'] as const,
}

// ---------------------------------------------------------------- fleet

export function useFleetSummary() {
  return useQuery({
    queryKey: qk.fleetSummary,
    queryFn: () => api.get<FleetSummary>('/fleet/summary'),
  })
}

export function useVehicles() {
  return useQuery({
    queryKey: qk.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })
}

export function useVehicle(id: string | undefined) {
  return useQuery({
    queryKey: qk.vehicle(id ?? ''),
    queryFn: () => api.get<Vehicle>(`/vehicles/${id}`),
    enabled: Boolean(id),
  })
}

export function useVehicleDocuments(vehicleId: string | undefined) {
  return useQuery({
    queryKey: qk.vehicleDocuments(vehicleId ?? ''),
    queryFn: () => api.get<VehicleDocument[]>(`/vehicles/${vehicleId}/documents`),
    enabled: Boolean(vehicleId),
  })
}

export function useVehicleExpenses(vehicleId: string | undefined) {
  return useQuery({
    queryKey: qk.vehicleExpenses(vehicleId ?? ''),
    queryFn: () => api.get<VehicleExpense[]>(`/vehicles/${vehicleId}/expenses`),
    enabled: Boolean(vehicleId),
  })
}

export function useDrivers() {
  return useQuery({
    queryKey: qk.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
  })
}

export function useDriver(id: string | undefined) {
  return useQuery({
    queryKey: qk.driver(id ?? ''),
    queryFn: () => api.get<Driver>(`/drivers/${id}`),
    enabled: Boolean(id),
  })
}

// ---------------------------------------------------------------- trips

export function useTrips() {
  return useQuery({
    queryKey: qk.trips,
    queryFn: () => api.get<Trip[]>('/trips'),
  })
}

export function useTrip(id: string | undefined) {
  return useQuery({
    queryKey: qk.trip(id ?? ''),
    queryFn: () => api.get<Trip>(`/trips/${id}`),
    enabled: Boolean(id),
  })
}

export function useTripExpenses(tripId: string | undefined) {
  return useQuery({
    queryKey: qk.tripExpenses(tripId ?? ''),
    queryFn: () => api.get<TripExpense[]>(`/trips/${tripId}/expenses`),
    enabled: Boolean(tripId),
  })
}

export function useTripProfit(tripId: string | undefined) {
  return useQuery({
    queryKey: qk.tripProfit(tripId ?? ''),
    queryFn: () => api.get<TripProfit>(`/trips/${tripId}/profit`),
    enabled: Boolean(tripId),
  })
}

export function useTripDriverCash(tripId: string | undefined) {
  return useQuery({
    queryKey: qk.tripDriverCash(tripId ?? ''),
    queryFn: () => api.get<TripDriverCash>(`/trips/${tripId}/driver-cash`),
    enabled: Boolean(tripId),
  })
}

export function useTripSummary(from: string, to: string) {
  return useQuery({
    queryKey: qk.tripSummary(from, to),
    queryFn: () => api.get<TripSummaryRow[]>('/trips/summary', { from, to }),
  })
}

// ---------------------------------------------------------------- ledger

export function useParties() {
  return useQuery({
    queryKey: qk.parties,
    queryFn: () => api.get<Party[]>('/parties'),
  })
}

export function useParty(id: string | undefined) {
  return useQuery({
    queryKey: qk.party(id ?? ''),
    queryFn: () => api.get<Party>(`/parties/${id}`),
    enabled: Boolean(id),
  })
}

export function usePartyEntries(partyId: string | undefined) {
  return useQuery({
    queryKey: qk.partyEntries(partyId ?? ''),
    queryFn: () => api.get<LedgerEntry[]>(`/parties/${partyId}/entries`),
    enabled: Boolean(partyId),
  })
}

/**
 * Reminders, pending only.
 *
 * The backend's GET /reminders filters to PENDING on the server, so "all
 * reminders" and "pending reminders" are the same set. The due-soon list is a
 * separate call that keeps every status.
 */
export function useReminders() {
  return useQuery({
    queryKey: qk.reminders,
    queryFn: () => api.get<PaymentReminder[]>('/reminders'),
  })
}

export function useDueReminders(days = 7) {
  return useQuery({
    queryKey: ['reminders', 'due-soon', days],
    queryFn: () => api.get<PaymentReminder[]>('/reminders/due-soon', { days }),
  })
}

// ---------------------------------------------------------------- maintenance

export function useMaintenance() {
  return useQuery({
    queryKey: qk.maintenance,
    queryFn: () => api.get<MaintenanceRecord[]>('/maintenance'),
  })
}

export function useDueSoonMaintenance(days = 30) {
  return useQuery({
    queryKey: ['maintenance', 'due-soon', days],
    queryFn: () => api.get<MaintenanceRecord[]>('/maintenance/due-soon', { days }),
  })
}

export function useVehicleMaintenance(vehicleId: string | undefined) {
  return useQuery({
    queryKey: qk.vehicleMaintenance(vehicleId ?? ''),
    queryFn: () => api.get<MaintenanceRecord[]>(`/vehicles/${vehicleId}/maintenance`),
    enabled: Boolean(vehicleId),
  })
}

export function useVehicleWorkOrders(vehicleId: string | undefined) {
  return useQuery({
    queryKey: qk.vehicleWorkOrders(vehicleId ?? ''),
    queryFn: () => api.get<WorkOrder[]>(`/vehicles/${vehicleId}/work-orders`),
    enabled: Boolean(vehicleId),
  })
}

export function useOpenWorkOrders() {
  return useQuery({
    queryKey: qk.workOrdersOpen,
    queryFn: () => api.get<WorkOrder[]>('/work-orders/open'),
  })
}

// ---------------------------------------------------------------- compliance

export function useExpiringVehicleDocuments(days = 30) {
  return useQuery({
    queryKey: qk.expiringVehicleDocs(days),
    queryFn: () => api.get<VehicleDocument[]>('/compliance/vehicle-documents/expiring', { days }),
  })
}

export function useExpiredVehicleDocuments() {
  return useQuery({
    queryKey: qk.expiredVehicleDocs,
    queryFn: () => api.get<VehicleDocument[]>('/compliance/vehicle-documents/expired'),
  })
}

export function useExpiringDriverDocuments(days = 30) {
  return useQuery({
    queryKey: qk.expiringDriverDocs(days),
    queryFn: () => api.get<DriverDocument[]>('/compliance/driver-documents/expiring', { days }),
  })
}

export function useExpiredDriverDocuments() {
  return useQuery({
    queryKey: qk.expiredDriverDocs,
    queryFn: () => api.get<DriverDocument[]>('/compliance/driver-documents/expired'),
  })
}

// ---------------------------------------------------------------- reports

export function useUtilization(from: string, to: string) {
  return useQuery({
    queryKey: qk.utilization(from, to),
    queryFn: () => api.get<UtilizationReport>('/reports/utilization', { from, to }),
  })
}

export function useFinancials(from: string, to: string) {
  return useQuery({
    queryKey: qk.financials(from, to),
    queryFn: () => api.get<FinancialReport>('/reports/financials', { from, to }),
  })
}

export function useFuelSpend(from: string, to: string) {
  return useQuery({
    queryKey: qk.fuelSpend(from, to),
    queryFn: () => api.get<FuelSpendReport>('/reports/fuel-spend', { from, to }),
  })
}

export function useReceivables() {
  return useQuery({
    queryKey: qk.receivables,
    queryFn: () => api.get<ReceivableRow[]>('/reports/receivables'),
  })
}

// ---------------------------------------------------------------- mutations

/**
 * Invalidates a set of query keys after a write.
 *
 * React Query matches query keys by prefix, so invalidating ['trips'] also
 * invalidates ['trips', 'summary', ...] and ['trips', id, 'expenses'] — one entry
 * covers the lot.
 */
export function useInvalidate() {
  const qc = useQueryClient()

  return (keys: readonly (readonly unknown[])[]) => {
    for (const key of keys) {
      qc.invalidateQueries({ queryKey: key })
    }
  }
}

/**
 * Invalidates everything a trip write can touch.
 *
 * Adding a trip expense changes the trip, its profit, the vehicle's expense list and
 * the dashboard totals. Invalidating only the list the operator is looking at would
 * leave the profit figure on screen stale — which on a money screen is worse than a
 * slow refresh.
 */
export function useInvalidateTrip() {
  const invalidate = useInvalidate()

  return (tripId?: string) => {
    invalidate([qk.trips]) // covers trips, trip(id), trip summaries, trip expenses
    invalidate([qk.fleetSummary])
    invalidate([qk.parties]) // the balance moved when the ledger was posted
    invalidate([['reports']]) // financials, utilisation, fuel spend, receivables
    if (tripId) {
      invalidate([qk.tripProfit(tripId)])
      invalidate([qk.tripDriverCash(tripId)])
    }
  }
}

/** Invalidates everything a ledger write can touch. */
export function useInvalidateLedger() {
  const invalidate = useInvalidate()

  return (partyId?: string) => {
    invalidate([qk.parties])
    invalidate([['reports']])
    if (partyId) invalidate([qk.partyEntries(partyId)])
  }
}

/** Invalidates everything a vehicle or driver write can touch. */
export function useInvalidateFleet() {
  const invalidate = useInvalidate()

  return (vehicleId?: string, driverId?: string) => {
    invalidate([qk.vehicles])
    invalidate([qk.drivers])
    invalidate([qk.fleetSummary])
    invalidate([['reports']])
    invalidate([qk.maintenance])
    invalidate([qk.workOrdersOpen])
    if (vehicleId) {
      invalidate([qk.vehicleDocuments(vehicleId)])
      invalidate([qk.vehicleMaintenance(vehicleId)])
      invalidate([qk.vehicleWorkOrders(vehicleId)])
      invalidate([qk.vehicleExpenses(vehicleId)])
    }
    if (driverId) {
      invalidate([['compliance']])
    }
  }
}

export function useMutationWithInvalidation<TVars, TData>(
  fn: (vars: TVars) => Promise<TData>,
  invalidate: () => void,
) {
  return useMutation({
    mutationFn: fn,
    onSuccess: invalidate,
  })
}

// ---------------------------------------------------------------- users

export function useUsers() {
  return useQuery({
    queryKey: qk.users,
    queryFn: () => api.get<User[]>('/users'),
  })
}

export function useUser(id: string | undefined) {
  return useQuery({
    queryKey: qk.user(id ?? ''),
    queryFn: () => api.get<User>(`/users/${id}`),
    enabled: Boolean(id),
  })
}

export function useInvalidateUsers() {
  const invalidate = useInvalidate()

  return () => {
    invalidate([qk.users])
  }
}

// ---------------------------------------------------------------- platform admin

export interface PlatformDashboardMetrics {
  totalOrganisations: number
  activeOrganisations: number
  trialOrganisations: number
  graceOrganisations: number
  suspendedOrganisations: number
  planDistribution: Record<string, number>
  totalUsers: number
  activeUsers: number
  roleDistribution: Record<string, number>
  licenseSeats: {
    adminTotal: number
    adminUsed: number
    adminAvailable: number
    fleetOwnerTotal: number
    fleetOwnerUsed: number
    fleetOwnerAvailable: number
  }
  recentOrganisations: Array<{
    id: string
    name: string
    status: string
    plan: string
    createdAt: string
  }>
}

export interface PlatformOrganisation {
  id: string
  name: string
  gstNo: string | null
  status: OrgStatus
  plan: SubscriptionPlan
  userCount: number
  adminCount: number
  licenseAdminSeats: number
  licenseFleetOwnerSeats: number
  createdAt: string
  updatedAt: string
}

export function usePlatformDashboard(enabled = true) {
  return useQuery<PlatformDashboardMetrics>({
    queryKey: ['platform', 'admin', 'dashboard'],
    queryFn: () => api.get<PlatformDashboardMetrics>('/platform/admin/dashboard'),
    enabled,
  })
}

export function usePlatformOrganisations() {
  return useQuery<PlatformOrganisation[]>({
    queryKey: ['platform', 'admin', 'organisations'],
    queryFn: () => api.get<PlatformOrganisation[]>('/platform/admin/organisations'),
  })
}

export function usePlatformOrganisation(id: string | undefined) {
  return useQuery<OrganisationWhiteLabel>({
    queryKey: ['platform', 'admin', 'organisations', id],
    queryFn: () => api.get<OrganisationWhiteLabel>(`/platform/admin/organisations/${id}`),
    enabled: Boolean(id),
  })
}

export function useCreateOrganisation() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (dto: OrganisationCreate) => api.post<OrganisationWhiteLabel>('/platform/admin/organisations', dto),
    onSuccess: () => invalidate([['platform', 'admin', 'organisations']]),
  })
}

export function useUpdateOrganisation() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: OrganisationUpdate }) =>
      api.put<OrganisationWhiteLabel>(`/platform/admin/organisations/${id}/white-label`, dto),
    onSuccess: () => invalidate([['platform', 'admin', 'organisations']]),
  })
}

export function useUpdateOrganisationSettings() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: OrganisationUpdate }) =>
      api.put<OrganisationWhiteLabel>(`/platform/admin/organisations/${id}/settings`, dto),
    onSuccess: () => invalidate([['platform', 'admin', 'organisations']]),
  })
}

export function useSuspendOrganisation() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (id: string) => api.post<void>(`/platform/admin/organisations/${id}/suspend`),
    onSuccess: () => invalidate([['platform', 'admin', 'organisations']]),
  })
}

export function useActivateOrganisation() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (id: string) => api.post<void>(`/platform/admin/organisations/${id}/activate`),
    onSuccess: () => invalidate([['platform', 'admin', 'organisations']]),
  })
}
