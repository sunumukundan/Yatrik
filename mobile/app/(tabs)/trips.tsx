/**
 * Mobile Trips page - matches web TripsPage.tsx
 * Trip list with create modal, detail modal with expenses/profit/driver cash
 */

import { useState, useCallback } from 'react'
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
  TRIP_STATUS_TONE,
  VEHICLE_STATUS_TONE,
  DRIVER_STATUS_TONE,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
} from '@/components/ui'
import { MoneyInput } from '@/components/form'
import { useTrips, useVehicles, useDrivers, useInvalidateFleet, useTrip, useTripExpenses, useTripProfit, useTripDriverCash } from '@/lib/queries'
import type { TripExpense, TripDriverCash } from '@/types'
import { prettyDate, prettyDateTime, formatMoney, generateClientRef, parseMoneyToPaise } from '@/lib/utils'

type TripStatus = 'PLANNED' | 'RUNNING' | 'COMPLETED' | 'CANCELLED'

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PLANNED', label: 'Planned' },
  { value: 'RUNNING', label: 'Running' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const VEHICLE_TYPE_OPTIONS = [
  { value: '', label: 'Select Vehicle' },
  { value: 'LIGHT', label: 'Light' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HEAVY', label: 'Heavy' },
]

export default function TripsPage() {
  const { session } = useAuth()
  const canManage = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(session?.role ?? '')
  const router = useRouter()
  const invalidateFleet = useInvalidateFleet()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showExpenseModal, setShowExpenseModal] = useState(false)
  const [showDriverCashModal, setShowDriverCashModal] = useState(false)

  // Create form state
  const [formVehicleId, setFormVehicleId] = useState('')
  const [formDriverId, setFormDriverId] = useState('')
  const [formStartLocation, setFormStartLocation] = useState('')
  const [formEndLocation, setFormEndLocation] = useState('')
  const [formStartTime, setFormStartTime] = useState('')
  const [formExpectedEndTime, setFormExpectedEndTime] = useState('')
  const [formFreightAmount, setFormFreightAmount] = useState('')
  const [formAdvanceAmount, setFormAdvanceAmount] = useState('')
  const [formStatus, setFormStatus] = useState<TripStatus>('PLANNED')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Detail/Expense form state
  const [expenseType, setExpenseType] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expenseDescription, setExpenseDescription] = useState('')
  const [isExpenseSubmitting, setIsExpenseSubmitting] = useState(false)
  const [driverCashAmount, setDriverCashAmount] = useState('')
  const [driverCashDescription, setDriverCashDescription] = useState('')
  const [isDriverCashSubmitting, setIsDriverCashSubmitting] = useState(false)

  // Fetch data
  const tripsQuery = useTrips()
  const vehiclesQuery = useVehicles()
  const driversQuery = useDrivers()
  const trips = tripsQuery.data ?? []
  const vehicles = vehiclesQuery.data ?? []
  const drivers = driversQuery.data ?? []
  const isLoading = tripsQuery.isLoading

  const filteredTrips = trips.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return t.tripNo.toLowerCase().includes(q) || t.startLocation.toLowerCase().includes(q) || t.endLocation.toLowerCase().includes(q)
  })

  const availableVehicles = vehicles.filter(v => v.status === 'ACTIVE' || v.status === 'IDLE')
  const availableDrivers = drivers.filter(d => d.status === 'ACTIVE')

  const handleCreateSubmit = async () => {
    if (!formVehicleId || !formDriverId || !formStartLocation || !formEndLocation || !formStartTime) {
      setFormError('All required fields must be filled')
      return
    }
    if (!formFreightAmount) {
      setFormError('Freight amount is required')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      await fetch('/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: formVehicleId,
          driverId: formDriverId,
          startLocation: formStartLocation.trim(),
          endLocation: formEndLocation.trim(),
          startTime: formStartTime,
          expectedEndTime: formExpectedEndTime || null,
          freightAmountPaise: parseMoneyToPaise(formFreightAmount),
          advanceAmountPaise: parseMoneyToPaise(formAdvanceAmount || '0'),
          status: formStatus,
          clientRef: generateClientRef('trip'),
        }),
      })
      setShowCreateModal(false)
      resetForm()
      invalidateFleet()
    } catch (err: any) {
      setFormError(err.message || 'Failed to create trip')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddExpense = async () => {
    if (!selectedTripId || !expenseType || !expenseAmount) {
      return
    }
    setIsExpenseSubmitting(true)
    try {
      await fetch(`/trips/${selectedTripId}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: expenseType,
          amountPaise: parseMoneyToPaise(expenseAmount),
          description: expenseDescription.trim() || null,
          clientRef: generateClientRef('expense'),
        }),
      })
      setShowExpenseModal(false)
      resetExpenseForm()
      invalidateFleet()
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add expense')
    } finally {
      setIsExpenseSubmitting(false)
    }
  }

  const handleAddDriverCash = async () => {
    if (!selectedTripId || !driverCashAmount) {
      return
    }
    setIsDriverCashSubmitting(true)
    try {
      await fetch(`/trips/${selectedTripId}/driver-cash`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountPaise: parseMoneyToPaise(driverCashAmount),
          description: driverCashDescription.trim() || null,
          clientRef: generateClientRef('driver-cash'),
        }),
      })
      setShowDriverCashModal(false)
      resetDriverCashForm()
      invalidateFleet()
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add driver cash')
    } finally {
      setIsDriverCashSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormVehicleId('')
    setFormDriverId('')
    setFormStartLocation('')
    setFormEndLocation('')
    setFormStartTime('')
    setFormExpectedEndTime('')
    setFormFreightAmount('')
    setFormAdvanceAmount('')
    setFormStatus('PLANNED')
    setFormError(null)
  }

  const resetExpenseForm = () => {
    setExpenseType('')
    setExpenseAmount('')
    setExpenseDescription('')
  }

  const resetDriverCashForm = () => {
    setDriverCashAmount('')
    setDriverCashDescription('')
  }

  const openDetailModal = async (tripId: string) => {
    setSelectedTripId(tripId)
    setShowDetailModal(true)
  }

  const openExpenseModal = () => {
    setShowExpenseModal(true)
  }

  const openDriverCashModal = () => {
    setShowDriverCashModal(true)
  }

  if (isLoading) return <LoadingState label="Loading trips…" />

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Trips"
        description={`${trips.length} trip${trips.length !== 1 ? 's' : ''}`}
        actions={canManage && (
          <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
            <Ionicons name="add" size={18} color={Colors.surface} />
            Add Trip
          </Button>
        )}
      />

      {/* Search and Filter */}
      <Card style={styles.filterCard}>
        <Input
          label="Search"
          placeholder="Search by trip number, route..."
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

      {/* Trip List */}
      {filteredTrips.length === 0 ? (
        <Card style={styles.emptyCard}>
          <EmptyState
            title={trips.length ? 'No trips match' : 'No trips yet'}
            description={trips.length ? 'Try a different search term or clear the filters.' : 'Create your first trip to get started.'}
            action={canManage && (
              <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
                Create Trip
              </Button>
            )}
          />
        </Card>
      ) : (
        <Card style={styles.listCard}>
          {filteredTrips.map((trip) => (
            <TouchableOpacity
              key={trip.id}
              style={styles.listItem}
              onPress={() => openDetailModal(trip.id)}
              activeOpacity={0.85}
            >
              <View style={styles.listItemLeft}>
                <View style={styles.tripIcon}>
                  <Ionicons name="navigate-outline" size={24} color={Colors.brand600} />
                </View>
                <View style={styles.listItemText}>
                  <View style={styles.listItemHeader}>
                    <Text style={styles.listItemTripNo}>#{trip.tripNo}</Text>
                    <Badge tone={TRIP_STATUS_TONE[trip.status] ?? 'neutral'}>{trip.status}</Badge>
                  </View>
                  <Text style={styles.listItemRoute}>
                    <Ionicons name="location-outline" size={14} color={Colors.ink400} />
                    {trip.startLocation} → {trip.endLocation}
                  </Text>
                  <View style={styles.listItemMeta}>
                    <Text style={styles.listItemMetaItem}>
                      <Ionicons name="calendar-outline" size={14} color={Colors.ink400} />
                      {prettyDateTime(trip.startTime)}
                    </Text>
                    <Text style={styles.listItemMetaItem}>
                      <Ionicons name="cash-outline" size={14} color={Colors.ink400} />
                      {formatMoney(trip.freightAmountPaise)}
                    </Text>
                  </View>
                  <View style={styles.listItemAssignment}>
                    {trip.vehicle && (
                      <Text style={styles.listItemAssignmentItem}>
                        <Ionicons name="car-outline" size={14} color={Colors.ink400} />
                        {trip.vehicle.regNo} ({trip.vehicle.type})
                      </Text>
                    )}
                    {trip.driver && (
                      <Text style={styles.listItemAssignmentItem}>
                        <Ionicons name="person-outline" size={14} color={Colors.ink400} />
                        {trip.driver.name}
                      </Text>
                    )}
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
            </TouchableOpacity>
          ))}
        </Card>
      )}

      {/* Create Trip Modal */}
      {showCreateModal && (
        <TripFormModal
          title="Create Trip"
          vehicleId={formVehicleId}
          setVehicleId={setFormVehicleId}
          driverId={formDriverId}
          setDriverId={setFormDriverId}
          startLocation={formStartLocation}
          setStartLocation={setFormStartLocation}
          endLocation={formEndLocation}
          setEndLocation={setFormEndLocation}
          startTime={formStartTime}
          setStartTime={setFormStartTime}
          expectedEndTime={formExpectedEndTime}
          setExpectedEndTime={setFormExpectedEndTime}
          freightAmount={formFreightAmount}
          setFreightAmount={setFormFreightAmount}
          advanceAmount={formAdvanceAmount}
          setAdvanceAmount={setFormAdvanceAmount}
          status={formStatus}
          setStatus={setFormStatus}
          error={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleCreateSubmit}
          onClose={() => { setShowCreateModal(false); resetForm(); }}
          vehicles={availableVehicles}
          drivers={availableDrivers}
        />
      )}

      {/* Trip Detail Modal */}
      {showDetailModal && selectedTripId && (
        <TripDetailModal
          tripId={selectedTripId}
          onClose={() => { setShowDetailModal(false); setSelectedTripId(null); }}
          onAddExpense={openExpenseModal}
          onAddDriverCash={openDriverCashModal}
        />
      )}

      {/* Add Expense Modal */}
      {showExpenseModal && selectedTripId && (
        <ExpenseModal
          tripId={selectedTripId}
          expenseType={expenseType}
          setExpenseType={setExpenseType}
          expenseAmount={expenseAmount}
          setExpenseAmount={setExpenseAmount}
          expenseDescription={expenseDescription}
          setExpenseDescription={setExpenseDescription}
          isSubmitting={isExpenseSubmitting}
          onSubmit={handleAddExpense}
          onClose={() => { setShowExpenseModal(false); resetExpenseForm(); }}
        />
      )}

      {/* Add Driver Cash Modal */}
      {showDriverCashModal && selectedTripId && (
        <DriverCashModal
          tripId={selectedTripId}
          driverCashAmount={driverCashAmount}
          setDriverCashAmount={setDriverCashAmount}
          driverCashDescription={driverCashDescription}
          setDriverCashDescription={setDriverCashDescription}
          isSubmitting={isDriverCashSubmitting}
          onSubmit={handleAddDriverCash}
          onClose={() => { setShowDriverCashModal(false); resetDriverCashForm(); }}
        />
      )}
    </ScrollView>
  )
}

function TripFormModal({ title, vehicleId, setVehicleId, driverId, setDriverId, startLocation, setStartLocation, endLocation, setEndLocation, startTime, setStartTime, expectedEndTime, setExpectedEndTime, freightAmount, setFreightAmount, advanceAmount, setAdvanceAmount, status, setStatus, error, isSubmitting, onSubmit, onClose, vehicles, drivers }: any) {
  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>{title}</Text>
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
          onChange={setVehicleId}
          options={vehicles.map((v: { id: string; regNo: string; type: string; makeModel: string | null }) => ({ value: v.id, label: `${v.regNo} (${v.type}) - ${v.makeModel || 'N/A'}` }))}
          placeholder="Select vehicle"
        />

        <OptionSelect
          label="Driver"
          value={driverId}
          onChange={setDriverId}
          options={drivers.map((d: { id: string; name: string; phone: string }) => ({ value: d.id, label: `${d.name} - ${d.phone}` }))}
          placeholder="Select driver"
        />

        <Input
          label="Start Location"
          placeholder="Mumbai, Maharashtra"
          value={startLocation}
          onChangeText={setStartLocation}
          autoCapitalize="words"
          required
        />

        <Input
          label="End Location"
          placeholder="Delhi, NCR"
          value={endLocation}
          onChangeText={setEndLocation}
          autoCapitalize="words"
          required
        />

        <Input
          label="Start Date & Time"
          placeholder="YYYY-MM-DDTHH:MM"
          value={startTime}
          onChangeText={setStartTime}
          keyboardType="datetime"
          required
        />

        <Input
          label="Expected End Date & Time"
          placeholder="YYYY-MM-DDTHH:MM"
          value={expectedEndTime}
          onChangeText={setExpectedEndTime}
          keyboardType="datetime"
          hint="Optional"
        />

        <MoneyInput
          label="Freight Amount"
          placeholder="0.00"
          value={freightAmount}
          onChange={setFreightAmount}
          required
        />

        <MoneyInput
          label="Advance Amount"
          placeholder="0.00"
          value={advanceAmount}
          onChange={setAdvanceAmount}
          hint="Optional"
        />

        <OptionSelect
          label="Status"
          value={status}
          onChange={(v) => setStatus(v as TripStatus)}
          options={STATUS_OPTIONS.filter(o => o.value)}
          placeholder="Select status"
        />

        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            Create Trip
          </Button>
        </View>
      </ScrollView>
    </View>
  )
}

function TripDetailModal({ tripId, onClose, onAddExpense, onAddDriverCash }: any) {
  const tripQuery = useTrip(tripId)
  const expensesQuery = useTripExpenses(tripId)
  const profitQuery = useTripProfit(tripId)
  const driverCashQuery = useTripDriverCash(tripId)
  const trip = tripQuery.data
  const expenses = expensesQuery.data ?? []
  const profit = profitQuery.data
  const driverCash = driverCashQuery.data

  if (tripQuery.isLoading) {
    return (
      <View style={styles.formModal}>
        <View style={styles.formModalHeader}>
          <Text style={styles.formModalTitle}>Trip Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
            <Ionicons name="close" size={24} color={Colors.ink500} />
          </TouchableOpacity>
        </View>
        <View style={styles.formModalBody}>
          <LoadingState label="Loading trip details…" />
        </View>
      </View>
    )
  }

  if (!trip) {
    return (
      <View style={styles.formModal}>
        <View style={styles.formModalHeader}>
          <Text style={styles.formModalTitle}>Trip Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
            <Ionicons name="close" size={24} color={Colors.ink500} />
          </TouchableOpacity>
        </View>
        <View style={styles.formModalBody}>
          <EmptyState title="Trip not found" />
        </View>
      </View>
    )
  }

  const totalExpenses = expenses.reduce((sum: number, e: TripExpense) => sum + (e.amount || 0), 0)
  const totalDriverCash = driverCash?.driverAdvance ?? 0

  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>Trip #{trip.tripNo}</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        {/* Route Info */}
        <View style={styles.detailSection}>
          <SectionTitle children="Route" />
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>From</Text>
              <Text style={styles.detailValue}>{trip.startLocation}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>To</Text>
              <Text style={styles.detailValue}>{trip.endLocation}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Start</Text>
              <Text style={styles.detailValue}>{prettyDateTime(trip.startTime)}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Expected End</Text>
              <Text style={styles.detailValue}>{trip.expectedEndTime ? prettyDateTime(trip.expectedEndTime) : '—'}</Text>
            </View>
          </View>
          {trip.actualEndTime && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Actual End</Text>
              <Text style={styles.detailValue}>{prettyDateTime(trip.actualEndTime)}</Text>
            </View>
          )}
        </View>

        {/* Assignment */}
        <View style={styles.detailSection}>
          <SectionTitle children="Assignment" />
          <View style={styles.detailRow}>
            {trip.vehicle && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Vehicle</Text>
                <Text style={styles.detailValue}>
                  {trip.vehicle.regNo} ({trip.vehicle.type})
                  {trip.vehicle.makeModel && ` - ${trip.vehicle.makeModel}`}
                </Text>
              </View>
            )}
            {trip.driver && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Driver</Text>
                <Text style={styles.detailValue}>{trip.driver.name} ({trip.driver.phone})</Text>
              </View>
            )}
          </View>
        </View>

        {/* Financial Summary */}
        <View style={styles.detailSection}>
          <SectionTitle children="Financial Summary" />
          <View style={styles.financialGrid}>
            <View style={styles.financialItem}>
              <Text style={styles.financialLabel}>Freight</Text>
              <Text style={styles.financialValuePositive}>{formatMoney(trip.freightAmountPaise)}</Text>
            </View>
            <View style={styles.financialItem}>
              <Text style={styles.financialLabel}>Advance</Text>
              <Text style={styles.financialValue}>{formatMoney(trip.advanceAmountPaise)}</Text>
            </View>
            <View style={styles.financialItem}>
              <Text style={styles.financialLabel}>Expenses</Text>
              <Text style={styles.financialValueNegative}>{formatMoney(totalExpenses)}</Text>
            </View>
            <View style={styles.financialItem}>
              <Text style={styles.financialLabel}>Driver Cash</Text>
              <Text style={styles.financialValueNegative}>{formatMoney(totalDriverCash)}</Text>
            </View>
            {profit && (
              <>
                <View style={styles.financialItem}>
                  <Text style={styles.financialLabel}>Net Profit</Text>
                  <Text style={[styles.financialValue, profit.profit >= 0 ? styles.financialValuePositive : styles.financialValueNegative]}>
                    {formatMoney(profit.profit)}
                  </Text>
                </View>
                <View style={styles.financialItem}>
                  <Text style={styles.financialLabel}>Margin</Text>
                  <Text style={styles.financialValue}>{(profit.profit / profit.freightAmount * 100).toFixed(1)}%</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Expenses */}
        <View style={styles.detailSection}>
          <View style={styles.detailSectionHeader}>
            <SectionTitle children="Expenses" />
            <Button variant="ghost" size="sm" onPress={onAddExpense}>
              <Ionicons name="add" size={16} color={Colors.brand600} />
              Add
            </Button>
          </View>
          {expenses.length === 0 ? (
            <Text style={styles.emptyDetailText}>No expenses recorded</Text>
          ) : (
            <View style={styles.expenseList}>
              {expenses.map((expense: TripExpense) => (
                <View key={expense.id} style={styles.expenseItem}>
                  <View style={styles.expenseInfo}>
                    <View style={styles.expenseHeader}>
                      <Text style={styles.expenseType}>{expense.category}</Text>
                      <Badge tone={expense.category === 'FUEL' ? 'info' : expense.category === 'TOLL' ? 'warning' : expense.category === 'REPAIR' ? 'danger' : 'neutral'}>{expense.category}</Badge>
                    </View>
                    {expense.note && <Text style={styles.expenseDesc}>{expense.note}</Text>}
                    <Text style={styles.expenseDate}>{prettyDate(expense.expenseDate)}</Text>
                  </View>
                  <Text style={styles.expenseAmount}>{formatMoney(expense.amount)}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Driver Cash */}
        <View style={styles.detailSection}>
          <View style={styles.detailSectionHeader}>
            <SectionTitle children="Driver Cash" />
            <Button variant="ghost" size="sm" onPress={onAddDriverCash}>
              <Ionicons name="add" size={16} color={Colors.brand600} />
              Add
            </Button>
          </View>
          {driverCash ? (
            <View style={styles.expenseList}>
              <View key="driver-cash" style={styles.expenseItem}>
                <View style={styles.expenseInfo}>
                  <Text style={styles.expenseType}>Cash to Driver</Text>
                  <Text style={styles.expenseDate}>{prettyDate(trip.startTime)}</Text>
                </View>
                <Text style={styles.expenseAmount}>{formatMoney(driverCash.driverAdvance ?? 0)}</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.emptyDetailText}>No driver cash entries</Text>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

function ExpenseModal({ tripId, expenseType, setExpenseType, expenseAmount, setExpenseAmount, expenseDescription, setExpenseDescription, isSubmitting, onSubmit, onClose }: any) {
  const EXPENSE_TYPES = [
    { value: 'FUEL', label: 'Fuel' },
    { value: 'TOLL', label: 'Toll' },
    { value: 'MAINTENANCE', label: 'Maintenance' },
    { value: 'FOOD', label: 'Food' },
    { value: 'OTHER', label: 'Other' },
  ]

  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>Add Expense</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        <OptionSelect
          label="Type"
          value={expenseType}
          onChange={setExpenseType}
          options={EXPENSE_TYPES}
          placeholder="Select expense type"
        />
        <MoneyInput
          label="Amount"
          placeholder="0.00"
          value={expenseAmount}
          onChange={setExpenseAmount}
          required
        />
        <Input
          label="Description"
          placeholder="Optional notes"
          value={expenseDescription}
          onChangeText={setExpenseDescription}
          hint="Optional"
        />
        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            Add Expense
          </Button>
        </View>
      </ScrollView>
    </View>
  )
}

function DriverCashModal({ tripId, driverCashAmount, setDriverCashAmount, driverCashDescription, setDriverCashDescription, isSubmitting, onSubmit, onClose }: any) {
  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>Add Driver Cash</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        <MoneyInput
          label="Amount"
          placeholder="0.00"
          value={driverCashAmount}
          onChange={setDriverCashAmount}
          required
        />
        <Input
          label="Description"
          placeholder="Optional notes"
          value={driverCashDescription}
          onChangeText={setDriverCashDescription}
          hint="Optional"
        />
        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            Add Cash
          </Button>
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
  tripIcon: {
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
  listItemTripNo: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink900,
    fontFamily: 'monospace',
  },
  listItemRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    fontSize: 13,
    color: Colors.ink600,
    marginTop: 2,
  },
  listItemMeta: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: 4,
  },
  listItemMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    fontSize: 12,
    color: Colors.ink500,
  },
  listItemAssignment: {
    marginTop: 4,
    gap: 4,
  },
  listItemAssignmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    fontSize: 12,
    color: Colors.ink500,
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
  detailSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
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
  financialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  financialItem: {
    flex: 1,
    minWidth: '45%',
  },
  financialLabel: {
    fontSize: 12,
    color: Colors.ink500,
    marginBottom: 2,
  },
  financialValue: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink900,
  },
  financialValuePositive: {
    color: Colors.success,
  },
  financialValueNegative: {
    color: Colors.danger,
  },
  expenseList: {
    gap: Spacing.sm,
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.ink50,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.ink200,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  expenseType: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  expenseDesc: {
    fontSize: 12,
    color: Colors.ink600,
    marginTop: 2,
  },
  expenseDate: {
    fontSize: 11,
    color: Colors.ink400,
    marginTop: 2,
  },
  expenseAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.danger,
    fontFamily: 'monospace',
  },
  emptyDetailText: {
    fontSize: 14,
    color: Colors.ink400,
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
})