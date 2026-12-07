/**
 * Human-readable labels for the backend's enums.
 *
 * The API speaks SCREAMING_SNAKE_CASE because that is what a Java enum serialises to.
 * A transport operator does not. "IN_SERVICE" on a screen means nothing; "Off the
 * road" means something, and it is what actually happens when a truck is in a garage.
 *
 * Anything not listed here falls back to a title-cased version of the raw value, so a
 * new backend enum still renders readably before the dashboard catches up.
 */

import type {
  DocType,
  DriverStatus,
  EntryType,
  ExpenseCategory,
  MaintenanceType,
  OrgStatus,
  PaidByType,
  PartyType,
  PaymentMode,
  ReminderChannel,
  ReminderStatus,
  ServiceScheduleStatus,
  SubscriptionPlan,
  TripStatus,
  UserRole,
  UserStatus,
  VehicleExpenseCategory,
  VehicleStatus,
  WorkOrderStatus,
} from './types'

type Labels<T extends string> = Record<T, string>

const VEHICLE_STATUS: Labels<VehicleStatus> = {
  ACTIVE: 'In service',
  IDLE: 'Idle',
  IN_SERVICE: 'Off the road',
  RETIRED: 'Retired',
}

const DRIVER_STATUS: Labels<DriverStatus> = {
  ACTIVE: 'Available',
  ON_TRIP: 'On a trip',
  INACTIVE: 'Inactive',
}

const TRIP_STATUS: Labels<TripStatus> = {
  PLANNED: 'Planned',
  RUNNING: 'Running',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

const MAINTENANCE_TYPE: Labels<MaintenanceType> = {
  ROUTINE_SERVICE: 'Routine service',
  REPAIR: 'Repair',
  BODY_WORK: 'Body work',
  TYRES: 'Tyres',
  OVERHAUL: 'Overhaul',
}

const WORK_ORDER_STATUS: Labels<WorkOrderStatus> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

const SCHEDULE_STATUS: Labels<ServiceScheduleStatus> = {
  PENDING: 'Pending',
  DUE: 'Due',
  SERVICED: 'Serviced',
}

const DOC_TYPE: Labels<DocType> = {
  RC: 'Registration certificate',
  INSURANCE: 'Insurance',
  PERMIT: 'Permit',
  FITNESS: 'Fitness',
  PUC: 'Pollution (PUC)',
  TAX: 'Tax',
  LICENCE: 'Licence',
}

const EXPENSE_CATEGORY: Labels<ExpenseCategory> = {
  FUEL: 'Fuel',
  TOLL: 'Toll',
  DRIVER_BATTA: 'Driver batta',
  REPAIR: 'Repair',
  LOADING: 'Loading',
  POLICE: 'Police / challan',
  OTHER: 'Other',
}

const VEHICLE_EXPENSE_CATEGORY: Labels<VehicleExpenseCategory> = {
  EMI: 'EMI',
  INSURANCE_PREMIUM: 'Insurance premium',
  SERVICING: 'Servicing',
  OTHER: 'Other',
}

const PAID_BY: Labels<PaidByType> = {
  DRIVER: 'Driver',
  OWNER: 'Owner',
}

const PARTY_TYPE: Labels<PartyType> = {
  CUSTOMER: 'Customer',
  SUPPLIER: 'Supplier',
  DRIVER: 'Driver',
}

const ENTRY_TYPE: Labels<EntryType> = {
  DEBIT: 'Debit',
  CREDIT: 'Credit',
}

const PAYMENT_MODE: Labels<PaymentMode> = {
  CASH: 'Cash',
  UPI: 'UPI',
  BANK: 'Bank transfer',
  CHEQUE: 'Cheque',
}

const REMINDER_CHANNEL: Labels<ReminderChannel> = {
  WHATSAPP: 'WhatsApp',
  SMS: 'SMS',
  PUSH: 'Push',
}

const REMINDER_STATUS: Labels<ReminderStatus> = {
  PENDING: 'Pending',
  SENT: 'Sent',
  FAILED: 'Failed',
}

const USER_ROLE: Labels<UserRole> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  FLEET_OWNER: 'Fleet Owner',
  DRIVER: 'Driver',
  ACCOUNTANT: 'Accountant',
}

const USER_STATUS: Labels<UserStatus> = {
  ACTIVE: 'Active',
  DISABLED: 'Disabled',
}

const ORG_STATUS: Labels<OrgStatus> = {
  ACTIVE: 'Active',
  TRIAL: 'Trial',
  GRACE: 'Grace period',
  SUSPENDED: 'Suspended',
  CANCELLED: 'Cancelled',
}

const SUBSCRIPTION_PLAN: Labels<SubscriptionPlan> = {
  FREE: 'Free',
  STARTER: 'Starter',
  GROWTH: 'Growth',
  ENTERPRISE: 'Enterprise',
}

/** Falls back to "Some value" for anything not in the table. */
function fallback(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function lookup<T extends string>(table: Labels<T>, value: T | string | null | undefined): string {
  if (!value) return '—'
  return table[value as T] ?? fallback(String(value))
}

export const label = {
  vehicleStatus: (v: VehicleStatus | string | null) => lookup(VEHICLE_STATUS, v),
  driverStatus: (v: DriverStatus | string | null) => lookup(DRIVER_STATUS, v),
  tripStatus: (v: TripStatus | string | null) => lookup(TRIP_STATUS, v),
  maintenanceType: (v: MaintenanceType | string | null) => lookup(MAINTENANCE_TYPE, v),
  workOrderStatus: (v: WorkOrderStatus | string | null) => lookup(WORK_ORDER_STATUS, v),
  scheduleStatus: (v: ServiceScheduleStatus | string | null) => lookup(SCHEDULE_STATUS, v),
  docType: (v: DocType | string | null) => lookup(DOC_TYPE, v),
  expenseCategory: (v: ExpenseCategory | string | null) => lookup(EXPENSE_CATEGORY, v),
  vehicleExpenseCategory: (v: VehicleExpenseCategory | string | null) =>
    lookup(VEHICLE_EXPENSE_CATEGORY, v),
  paidBy: (v: PaidByType | string | null) => lookup(PAID_BY, v),
  partyType: (v: PartyType | string | null) => lookup(PARTY_TYPE, v),
  entryType: (v: EntryType | string | null) => lookup(ENTRY_TYPE, v),
  paymentMode: (v: PaymentMode | string | null) => lookup(PAYMENT_MODE, v),
  reminderChannel: (v: ReminderChannel | string | null) => lookup(REMINDER_CHANNEL, v),
  reminderStatus: (v: ReminderStatus | string | null) => lookup(REMINDER_STATUS, v),
  userRole: (v: UserRole | string | null) => lookup(USER_ROLE, v),
  userStatus: (v: UserStatus | string | null) => lookup(USER_STATUS, v),
  orgStatus: (v: OrgStatus | string | null) => lookup(ORG_STATUS, v),
  subscriptionPlan: (v: SubscriptionPlan | string | null) => lookup(SUBSCRIPTION_PLAN, v),
}

/**
 * Common vehicle types, offered as quick-pick buttons on the vehicle form.
 * The backend stores `type` as free text, so these are suggestions, not a constraint —
 * anything the operator types is accepted.
 */
export const VEHICLE_TYPE_SUGGESTIONS = [
  'TRUCK',
  'CONTAINER',
  'TRAILER',
  'TEMPO',
  'MINI_TRUCK',
  'BOLERO',
  'BUS',
  'TANKER',
]

/** Display form of a vehicle type: TRUCK -> Truck. */
export function vehicleTypeLabel(type: string | null | undefined): string {
  if (!type) return '—'
  return fallback(type)
}
