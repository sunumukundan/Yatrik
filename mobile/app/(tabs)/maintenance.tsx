/**
 * Mobile Maintenance page - matches web MaintenancePage.tsx
 * Due services, work orders list, create/edit work order modals
 */

import { useState, useCallback, useMemo } from 'react'
import { View, Text, ScrollView, StyleSheet, Alert, TouchableOpacity } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons, MaterialIcons } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Input,
  OptionSelect,
  LoadingState,
  EmptyState,
  SectionTitle,
  VEHICLE_STATUS_TONE,
  WORK_ORDER_STATUS_TONE,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
  MoneyInput,
} from '@/components/ui'
import { useVehicles, useDueSoonMaintenance, useOpenWorkOrders, useWorkOrders, useWorkOrder, useInvalidateFleet } from '@/lib/queries'
import { prettyDate, formatMoney, generateClientRef, parseMoneyToPaise } from '@/lib/utils'
import type { WorkOrder, MaintenanceRecord, Vehicle } from '@/types'

type WorkOrderStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const WO_TYPE_OPTIONS = [
  { value: 'ROUTINE_SERVICE', label: 'Routine Service' },
  { value: 'REPAIR', label: 'Repair' },
  { value: 'BODY_WORK', label: 'Body Work' },
  { value: 'TYRES', label: 'Tyres' },
  { value: 'OVERHAUL', label: 'Overhaul' },
]

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
]

const PRIORITY_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  URGENT: 'danger',
}

const WO_TYPE_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  ROUTINE_SERVICE: 'info',
  REPAIR: 'warning',
  BODY_WORK: 'danger',
  TYRES: 'neutral',
  OVERHAUL: 'warning',
}

export default function MaintenancePage() {
  const { session } = useAuth()
  const canManage = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(session?.role ?? '')
  const router = useRouter()
  const invalidateFleet = useInvalidateFleet()

  const [tab, setTab] = useState<'due' | 'work-orders'>('due')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<string | null>(null)
  const [showCreateWOModal, setShowCreateWOModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)

  // Create form state
  const [formVehicleId, setFormVehicleId] = useState('')
  const [formType, setFormType] = useState<WorkOrderStatus>('OPEN')
  const [formWoType, setFormWoType] = useState('ROUTINE_SERVICE')
  const [formPriority, setFormPriority] = useState('MEDIUM')
  const [formTitle, setFormTitle] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formScheduledDate, setFormScheduledDate] = useState('')
  const [formEstimatedCost, setFormEstimatedCost] = useState('')
  const [formVendor, setFormVendor] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch data
  const vehiclesQuery = useVehicles()
  const dueMaintenanceQuery = useDueSoonMaintenance(30)
  const openWorkOrdersQuery = useOpenWorkOrders()
  const workOrdersQuery = useWorkOrders()
  const vehicles = vehiclesQuery.data ?? []
  const dueServices = dueMaintenanceQuery.data ?? []
  const openWorkOrders = openWorkOrdersQuery.data ?? []
  const workOrders = workOrdersQuery.data ?? []
  const isLoading = vehiclesQuery.isLoading || dueMaintenanceQuery.isLoading || openWorkOrdersQuery.isLoading

  // Helper to find vehicle by ID
  const getVehicleById = useCallback((vehicleId: string): Vehicle | undefined => {
    return vehicles.find(v => v.id === vehicleId)
  }, [vehicles])

  // Enhanced work orders with vehicle info
  const enhancedWorkOrders = useMemo(() => workOrders.map(wo => ({
    ...wo,
    vehicle: getVehicleById(wo.vehicleId),
  })), [workOrders, getVehicleById])

  // Enhanced due services with vehicle info
  const enhancedDueServices = useMemo(() => dueServices.map(service => ({
    ...service,
    vehicle: getVehicleById(service.vehicleId),
  })), [dueServices, getVehicleById])

  const filteredWorkOrders = enhancedWorkOrders.filter((wo) => {
    if (statusFilter && wo.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    const vehicleRegNo = wo.vehicle?.regNo?.toLowerCase() ?? ''
    return wo.id.toLowerCase().includes(q) || wo.description.toLowerCase().includes(q) || vehicleRegNo.includes(q)
  })

  // Due services filter
  const filteredDueServices = enhancedDueServices.filter((service) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    const vehicleRegNo = service.vehicle?.regNo?.toLowerCase() ?? ''
    return service.id.toLowerCase().includes(q) || service.description.toLowerCase().includes(q) || vehicleRegNo.includes(q)
  })

  const handleCreateWOSubmit = async () => {
    if (!formVehicleId || !formTitle || !formWoType || !formPriority) {
      setFormError('All required fields must be filled')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      await fetch('/maintenance/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: formVehicleId,
          type: formWoType,
          priority: formPriority,
          title: formTitle.trim(),
          description: formDescription.trim() || null,
          scheduledDate: formScheduledDate || null,
          estimatedCostPaise: parseMoneyToPaise(formEstimatedCost || '0'),
          vendor: formVendor.trim() || null,
          clientRef: generateClientRef('wo'),
        }),
      })
      setShowCreateWOModal(false)
      resetWOForm()
      invalidateFleet()
    } catch (err: any) {
      setFormError(err.message || 'Failed to create work order')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetWOForm = () => {
    setFormVehicleId('')
    setFormType('OPEN')
    setFormWoType('ROUTINE_SERVICE')
    setFormPriority('MEDIUM')
    setFormTitle('')
    setFormDescription('')
    setFormScheduledDate('')
    setFormEstimatedCost('')
    setFormVendor('')
    setFormError(null)
  }

  const openDetailModal = (workOrderId: string) => {
    setSelectedWorkOrderId(workOrderId)
    setShowDetailModal(true)
  }

  if (isLoading) return <LoadingState label="Loading maintenance…" />

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Maintenance"
        description={`${dueServices.length} due • ${openWorkOrders.length} open`}
        actions={canManage && (
          <Button variant="primary" onPress={() => { resetWOForm(); setShowCreateWOModal(true); setTab('work-orders'); }}>
            <Ionicons name="add" size={18} color={Colors.surface} />
            Create Work Order
          </Button>
        )}
      />

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, tab === 'due' && styles.tabActive]}
          onPress={() => setTab('due')}
        >
          <Ionicons name="time-outline" size={20} color={tab === 'due' ? Colors.brand600 : Colors.ink500} />
          <Text style={[styles.tabText, tab === 'due' && styles.tabTextActive]}>Due Services ({dueServices.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'work-orders' && styles.tabActive]}
          onPress={() => setTab('work-orders')}
        >
          <Ionicons name="construct-outline" size={20} color={tab === 'work-orders' ? Colors.brand600 : Colors.ink500} />
          <Text style={[styles.tabText, tab === 'work-orders' && styles.tabTextActive]}>Work Orders ({workOrders.length})</Text>
        </TouchableOpacity>
      </View>

      {tab === 'due' && (
        <>
          {/* Due Services */}
          {enhancedDueServices.length === 0 ? (
            <Card style={styles.emptyCard}>
              <EmptyState
                title="No services due"
                description="All vehicles are up to date on maintenance"
                icon={<Ionicons name="checkmark-circle-outline" size={48} color={Colors.success} />}
              />
            </Card>
          ) : (
            <Card style={styles.listCard}>
              {filteredDueServices.map((service) => (
                <TouchableOpacity
                  key={service.id}
                  style={styles.listItem}
                  activeOpacity={0.85}
                >
                  <View style={styles.listItemLeft}>
                    <View style={styles.serviceIcon}>
                      <Ionicons name="construct-outline" size={24} color={Colors.warning} />
                    </View>
                    <View style={styles.listItemText}>
                      <View style={styles.listItemHeader}>
                        <Text style={styles.listItemTitle}>{service.vehicle?.regNo ?? 'Unknown Vehicle'}</Text>
                        <Badge tone="warning">Due Soon</Badge>
                      </View>
                      <Text style={styles.listItemSubtitle}>{service.vehicle?.makeModel ?? ''}</Text>
                      <View style={styles.listItemMeta}>
                        <Text style={styles.listItemMetaItem}>
                          <Ionicons name="calendar-outline" size={14} color={Colors.ink400} />
                          Due: {service.dueDate ? prettyDate(service.dueDate) : '—'}
                        </Text>
                        <Text style={styles.listItemMetaItem}>
                          <Ionicons name="speedometer-outline" size={14} color={Colors.ink400} />
                          Due: {service.dueOdometerKm?.toLocaleString() ?? '—'} km
                        </Text>
                      </View>
                      {service.type && (
                        <Text style={styles.serviceType}>{service.type}</Text>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
                </TouchableOpacity>
              ))}
            </Card>
          )}

          {/* Upcoming Work Orders (Open) */}
          {openWorkOrders.length > 0 && (
            <>
              <SectionTitle children="Open Work Orders" action={null} />
              <Card style={styles.listCard}>
                {openWorkOrders.slice(0, 5).map((wo) => {
                  const vehicle = getVehicleById(wo.vehicleId)
                  return (
                    <TouchableOpacity
                      key={wo.id}
                      style={styles.listItem}
                      onPress={() => openDetailModal(wo.id)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.listItemLeft}>
                        <View style={styles.woIcon}>
                          <Ionicons name="construct-outline" size={24} color={Colors.danger} />
                        </View>
                        <View style={styles.listItemText}>
                          <View style={styles.listItemHeader}>
                            <Text style={styles.listItemTitle}>WO-{wo.id.slice(0, 8)}</Text>
                            <Badge tone={WORK_ORDER_STATUS_TONE[wo.status] ?? 'neutral'}>{wo.status}</Badge>
                          </View>
                          <Text style={styles.listItemSubtitle}>{wo.description}</Text>
                          <View style={styles.listItemMeta}>
                            <Text style={styles.listItemMetaItem}>
                              <Ionicons name="car-outline" size={14} color={Colors.ink400} />
                              {vehicle?.regNo ?? '—'}
                            </Text>
                            <Text style={styles.listItemMetaItem}>
                              <Ionicons name="flag-outline" size={14} color={Colors.ink400} />
                              {wo.type}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
                    </TouchableOpacity>
                  )
                })}
              </Card>
            </>
          )}
        </>
      )}

      {tab === 'work-orders' && (
        <>
          {/* Search and Filter */}
          <Card style={styles.filterCard}>
            <Input
              label="Search"
              placeholder="Search by WO number, title, vehicle..."
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
            <OptionSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_OPTIONS}
              placeholder="All Statuses"
            />
          </Card>

          {/* Work Orders List */}
          {filteredWorkOrders.length === 0 ? (
            <Card style={styles.emptyCard}>
              <EmptyState
                title={enhancedWorkOrders.length ? 'No work orders match' : 'No work orders yet'}
                description={enhancedWorkOrders.length ? 'Try a different search term or clear the filters.' : 'Create your first work order to get started.'}
                action={canManage && (
                  <Button variant="primary" onPress={() => { resetWOForm(); setShowCreateWOModal(true); }}>
                    Create Work Order
                  </Button>
                )}
              />
            </Card>
          ) : (
            <Card style={styles.listCard}>
              {filteredWorkOrders.map((wo) => (
                <TouchableOpacity
                  key={wo.id}
                  style={styles.listItem}
                  onPress={() => openDetailModal(wo.id)}
                  activeOpacity={0.85}
                >
                  <View style={styles.listItemLeft}>
                    <View style={styles.woIcon}>
                      <Ionicons name="construct-outline" size={24} color={Colors.brand600} />
                    </View>
                    <View style={styles.listItemText}>
                      <View style={styles.listItemHeader}>
                        <Text style={styles.listItemTitle}>WO-{wo.id.slice(0, 8)}</Text>
                        <Badge tone={WORK_ORDER_STATUS_TONE[wo.status] ?? 'neutral'}>{wo.status}</Badge>
                      </View>
                      <Text style={styles.listItemSubtitle}>{wo.description}</Text>
                      <View style={styles.listItemMeta}>
                        <Text style={styles.listItemMetaItem}>
                          <Ionicons name="car-outline" size={14} color={Colors.ink400} />
                          {wo.vehicle?.regNo ?? '—'}
                        </Text>
                        <Text style={styles.listItemMetaItem}>
                          <Ionicons name="flag-outline" size={14} color={Colors.ink400} />
                          {wo.type}
                        </Text>
                        <Text style={styles.listItemMetaItem}>
                          <Ionicons name="calendar-outline" size={14} color={Colors.ink400} />
                          {wo.scheduledFor ? prettyDate(wo.scheduledFor) : 'Unscheduled'}
                        </Text>
                      </View>
                      {wo.garageName && (
                        <Text style={styles.woVendor}>
                          <Ionicons name="business-outline" size={14} color={Colors.ink400} />
                          {wo.garageName}
                        </Text>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
                </TouchableOpacity>
              ))}
            </Card>
          )}
        </>
      )}

      {/* Create Work Order Modal */}
      {showCreateWOModal && (
        <WorkOrderFormModal
          modalTitle="Create Work Order"
          vehicleId={formVehicleId}
          setVehicleId={setFormVehicleId}
          type={formType}
          setType={setFormType}
          woType={formWoType}
          setWoType={setFormWoType}
          priority={formPriority}
          setPriority={setFormPriority}
          woTitle={formTitle}
          setTitle={setFormTitle}
          description={formDescription}
          setDescription={setFormDescription}
          scheduledDate={formScheduledDate}
          setScheduledDate={setFormScheduledDate}
          estimatedCost={formEstimatedCost}
          setEstimatedCost={setFormEstimatedCost}
          vendor={formVendor}
          setVendor={setFormVendor}
          error={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleCreateWOSubmit}
          onClose={() => { setShowCreateWOModal(false); resetWOForm(); }}
          vehicles={vehicles.filter(v => v.status === 'ACTIVE' || v.status === 'IDLE' || v.status === 'IN_SERVICE')}
        />
      )}

      {/* Work Order Detail Modal */}
      {showDetailModal && selectedWorkOrderId && (
        <WorkOrderDetailModal
          workOrderId={selectedWorkOrderId}
          onClose={() => { setShowDetailModal(false); setSelectedWorkOrderId(null); }}
          vehicles={vehicles}
        />
      )}
    </ScrollView>
  )
}

function WorkOrderFormModal({ modalTitle, vehicleId, setVehicleId, type, setType, woType, setWoType, priority, setPriority, woTitle, setTitle, description, setDescription, scheduledDate, setScheduledDate, estimatedCost, setEstimatedCost, vendor, setVendor, error, isSubmitting, onSubmit, onClose, vehicles }: any) {
  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>{modalTitle}</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        {error && (
          <View style={styles.formError}>
            <Text style={styles.formErrorText}>{error}</Text>
          </View>
        )}

        <OptionSelect
          label="Vehicle"
          value={vehicleId}
          onChange={(v: string) => setVehicleId(v)}
          options={vehicles.map((v: Vehicle) => ({ value: v.id, label: `${v.regNo} (${v.type}) - ${v.makeModel || 'N/A'}` }))}
          placeholder="Select vehicle"
          required
        />

        <OptionSelect
          label="Work Order Type"
          value={woType}
          onChange={setWoType}
          options={WO_TYPE_OPTIONS}
          placeholder="Select type"
          required
        />

        <OptionSelect
          label="Priority"
          value={priority}
          onChange={setPriority}
          options={PRIORITY_OPTIONS}
          placeholder="Select priority"
          required
        />

        <Input
          label="Title"
          placeholder="Brake pad replacement"
          value={woTitle}
          onChangeText={setTitle}
          autoCapitalize="words"
          required
        />

        <Input
          label="Description"
          placeholder="Details of work required..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        <Input
          label="Scheduled Date"
          placeholder="YYYY-MM-DD"
          value={scheduledDate}
          onChangeText={setScheduledDate}
          keyboardType="date-pad"
          hint="Optional"
        />

        <MoneyInput
          label="Estimated Cost"
          placeholder="0.00"
          value={estimatedCost}
          onChange={setEstimatedCost}
          hint="Optional"
        />

        <Input
          label="Vendor / Workshop"
          placeholder="ABC Motors"
          value={vendor}
          onChangeText={setVendor}
          autoCapitalize="words"
          hint="Optional"
        />

        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            Create Work Order
          </Button>
        </View>
      </ScrollView>
    </View>
  )
}

function WorkOrderDetailModal({ workOrderId, onClose, vehicles }: any) {
  const woQuery = useWorkOrder(workOrderId)
  const wo = woQuery.data

  if (woQuery.isLoading) {
    return (
      <View style={styles.formModal}>
        <View style={styles.formModalHeader}>
          <Text style={styles.formModalTitle}>Work Order Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
            <Ionicons name="close" size={24} color={Colors.ink500} />
          </TouchableOpacity>
        </View>
        <View style={styles.formModalBody}>
          <LoadingState label="Loading work order…" />
        </View>
      </View>
    )
  }

  if (!wo) {
    return (
      <View style={styles.formModal}>
        <View style={styles.formModalHeader}>
          <Text style={styles.formModalTitle}>Work Order Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
            <Ionicons name="close" size={24} color={Colors.ink500} />
          </TouchableOpacity>
        </View>
        <View style={styles.formModalBody}>
          <EmptyState title="Work order not found" />
        </View>
      </View>
    )
  }

  const vehicle = vehicles.find((v: Vehicle) => v.id === wo.vehicleId)

  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>WO-{wo.id.slice(0, 8)}</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.detailSection}>
          <View style={styles.detailHeader}>
            <Badge tone={WORK_ORDER_STATUS_TONE[wo.status] ?? 'neutral'} style={styles.detailStatusBadge}>{wo.status}</Badge>
            <Badge tone={PRIORITY_TONE['MEDIUM'] ?? 'neutral'} style={styles.detailPriorityBadge}>Medium</Badge>
            <Badge tone={WO_TYPE_TONE[wo.type] ?? 'neutral'} style={styles.detailTypeBadge}>{wo.type}</Badge>
          </View>
          <Text style={styles.detailTitle}>{wo.description}</Text>
        </View>

        {/* Vehicle Info */}
        {vehicle && (
          <View style={styles.detailSection}>
            <SectionTitle children="Vehicle" />
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Registration</Text>
                <Text style={styles.detailValue}>{vehicle.regNo}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Type</Text>
                <Text style={styles.detailValue}>{vehicle.type}</Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Make/Model</Text>
                <Text style={styles.detailValue}>{vehicle.makeModel ?? '—'}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Current KM</Text>
                <Text style={styles.detailValue}>{vehicle.lastServiceOdometerKm?.toLocaleString() ?? '—'} km</Text>
              </View>
            </View>
          </View>
        )}

        {/* Details */}
        <View style={styles.detailSection}>
          <SectionTitle children="Details" />
          {wo.description && (
            <Text style={styles.detailDescription}>{wo.description}</Text>
          )}
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Scheduled</Text>
              <Text style={styles.detailValue}>{wo.scheduledFor ? prettyDate(wo.scheduledFor) : 'Unscheduled'}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Completed</Text>
              <Text style={styles.detailValue}>{wo.completedAt ? prettyDate(wo.completedAt) : '—'}</Text>
            </View>
          </View>
          {wo.garageName && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Vendor</Text>
              <Text style={styles.detailValue}>{wo.garageName}</Text>
            </View>
          )}
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Cost</Text>
              <Text style={styles.detailValue}>{wo.costAmount ? formatMoney(wo.costAmount) : '—'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.ink100,
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: Spacing.md,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  tabActive: {
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.ink600,
  },
  tabTextActive: {
    color: Colors.brand600,
  },
  filterCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  searchInput: {
    marginBottom: Spacing.md,
  },
  filterSelect: {},
  emptyCard: {
    minHeight: 300,
  },
  listCard: {
    padding: 0,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    flex: 1,
  },
  serviceIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.warningLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  woIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.brand50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  listItemText: {
    flex: 1,
  },
  listItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  listItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink900,
  },
  listItemSubtitle: {
    fontSize: 13,
    color: Colors.ink500,
    marginTop: 2,
  },
  listItemMeta: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  listItemMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    fontSize: 12,
    color: Colors.ink500,
  },
  serviceType: {
    fontSize: 12,
    color: Colors.brand600,
    fontWeight: '500',
    marginTop: 4,
  },
  woVendor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 4,
  },
  sectionTitle: {
    marginTop: Spacing.lg,
  },

  // Form Modal
  formModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surface,
    zIndex: 100,
  },
  formModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  formModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.ink900,
  },
  formModalClose: {
    padding: Spacing.xs,
  },
  formModalBody: {
    flex: 1,
  },
  formModalContent: {
    padding: Spacing.md,
    paddingBottom: 100,
  },
  formError: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: Colors.danger,
    marginBottom: Spacing.md,
  },
  formErrorText: {
    color: Colors.danger,
    fontSize: 14,
    textAlign: 'center',
  },
  formModalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  formActionButton: {
    flex: 1,
  },

  // Detail Modal
  detailSection: {
    marginBottom: Spacing.lg,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  detailHeader: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
    marginBottom: Spacing.md,
  },
  detailStatusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  detailPriorityBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  detailTypeBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.ink900,
  },
  detailRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.ink500,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    color: Colors.ink900,
    fontWeight: '500',
  },
  detailDescription: {
    fontSize: 14,
    color: Colors.ink700,
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  partsList: {
    gap: Spacing.sm,
  },
  partItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.ink50,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.ink200,
  },
  partName: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  partDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  partQty: {
    fontSize: 12,
    color: Colors.ink600,
  },
  partCost: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.ink900,
    fontFamily: 'monospace',
  },
})