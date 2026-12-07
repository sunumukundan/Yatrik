/**
 * Mobile Vehicles page - matches web VehiclesPage.tsx
 * Fleet list with search/filter, create/edit/delete modals, detail view
 */

import { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, StyleSheet, Alert, Keyboard, TouchableOpacity } from 'react-native'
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
  ErrorState,
  SectionTitle,
  VEHICLE_STATUS_TONE,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
  Modal,
} from '@/components/ui'
import { useVehicles, useVehicle, useVehicleDocuments, useVehicleExpenses, useInvalidateFleet, api } from '@/lib/queries'
import { prettyDate, formatMoney, formatNumber, generateClientRef } from '@/lib/utils'

type VehicleStatus = 'ACTIVE' | 'IDLE' | 'IN_SERVICE' | 'RETIRED'

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'IDLE', label: 'Idle' },
  { value: 'IN_SERVICE', label: 'In Service' },
  { value: 'RETIRED', label: 'Retired' },
]

export default function VehiclesPage() {
  const { session } = useAuth()
  const canManage = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(session?.role ?? '')
  const router = useRouter()
  const invalidateFleet = useInvalidateFleet()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)

  // Form state
  const [formRegNo, setFormRegNo] = useState('')
  const [formType, setFormType] = useState('')
  const [formMakeModel, setFormMakeModel] = useState('')
  const [formCapacity, setFormCapacity] = useState('')
  const [formStatus, setFormStatus] = useState<VehicleStatus>('ACTIVE')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch vehicles
  const vehiclesQuery = useVehicles()
  const vehicleQuery = useVehicle(selectedVehicleId ?? undefined)
  const docsQuery = useVehicleDocuments(selectedVehicleId ?? undefined)
  const expensesQuery = useVehicleExpenses(selectedVehicleId ?? undefined)

  const vehicles = vehiclesQuery.data ?? []
  const isLoading = vehiclesQuery.isLoading

  const filteredVehicles = vehicles.filter((v) => {
    if (statusFilter && v.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return v.regNo.toLowerCase().includes(q) || (v.makeModel?.toLowerCase().includes(q) ?? false)
  })

  const handleCreateSubmit = async () => {
    if (!formRegNo.trim() || !formType.trim()) {
      setFormError('Registration number and type are required')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      await api.post('/vehicles', {
        regNo: formRegNo.trim().toUpperCase(),
        type: formType,
        makeModel: formMakeModel.trim() || null,
        capacityTons: formCapacity ? parseFloat(formCapacity) : null,
      })
      setShowCreateModal(false)
      resetForm()
      invalidateFleet()
    } catch (err: any) {
      setFormError(err.message || 'Failed to create vehicle')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditSubmit = async () => {
    if (!selectedVehicleId) return
    if (!formMakeModel.trim() && !formCapacity && !formStatus) {
      setFormError('No changes to save')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      const body: any = {}
      if (formMakeModel) body.makeModel = formMakeModel
      if (formCapacity) body.capacityTons = parseFloat(formCapacity)
      if (formStatus) body.status = formStatus

      await api.put(`/vehicles/${selectedVehicleId}`, body)
      setShowEditModal(false)
      resetForm()
      invalidateFleet()
      setSelectedVehicleId(null)
    } catch (err: any) {
      setFormError(err.message || 'Failed to update vehicle')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await api.del(`/vehicles/${id}`)
      invalidateFleet()
      if (selectedVehicleId === id) setSelectedVehicleId(null)
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete vehicle')
    }
  }

  const resetForm = () => {
    setFormRegNo('')
    setFormType('')
    setFormMakeModel('')
    setFormCapacity('')
    setFormStatus('ACTIVE')
    setFormError(null)
  }

  const openEditModal = (vehicle: any) => {
    setFormRegNo(vehicle.regNo)
    setFormType(vehicle.type)
    setFormMakeModel(vehicle.makeModel ?? '')
    setFormCapacity(vehicle.capacityTons?.toString() ?? '')
    setFormStatus(vehicle.status)
    setShowEditModal(true)
  }

  if (isLoading) return <LoadingState label="Loading vehicles…" />

  // Vehicle Detail Modal - rendered conditionally in JSX
  const renderVehicleDetailModal = () => {
    if (!selectedVehicleId || !vehicleQuery.data || !canManage) return null
    const vehicle = vehicleQuery.data
    return (
      <Modal
        open={true}
        title={vehicle.regNo}
        onClose={() => setSelectedVehicleId(null)}
        footer={
          <>
            <Button variant="secondary" onPress={() => { openEditModal(vehicle); setSelectedVehicleId(null); }}>
              <Ionicons name="create-outline" size={18} />
              Edit
            </Button>
            <Button variant="danger" onPress={() => {
              Alert.alert('Delete Vehicle', 'Are you sure?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => handleDelete(selectedVehicleId!) },
              ])
            }}>
              <Ionicons name="trash-outline" size={18} />
              Delete
            </Button>
          </>
        }
      >
        <ScrollView contentContainerStyle={styles.detailModalContent}>
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Registration</Text>
            <Text style={styles.detailValue}>{vehicle.regNo}</Text>
          </View>
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Type</Text>
            <Text style={styles.detailValue}>{vehicle.type}</Text>
          </View>
          {vehicle.makeModel && (
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Make/Model</Text>
              <Text style={styles.detailValue}>{vehicle.makeModel}</Text>
            </View>
          )}
          {vehicle.capacityTons && (
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Capacity</Text>
              <Text style={styles.detailValue}>{vehicle.capacityTons} tons</Text>
            </View>
          )}
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Status</Text>
            <Badge tone={VEHICLE_STATUS_TONE[vehicle.status] ?? 'neutral'} style={styles.detailBadge}>{vehicle.status}</Badge>
          </View>
          {vehicle.lastServiceOdometerKm && (
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Last Service Odometer</Text>
              <Text style={styles.detailValue}>{formatNumber(vehicle.lastServiceOdometerKm)} km</Text>
            </View>
          )}

          {/* Documents */}
          <View style={styles.detailSection}>
            <View style={styles.detailSectionHeader}>
              <Text style={styles.detailSectionTitle}>Documents</Text>
            </View>
            {docsQuery.data?.length === 0 ? (
              <Text style={styles.detailEmpty}>No documents</Text>
            ) : (
              docsQuery.data!.map((doc: any) => (
                <View key={doc.id} style={styles.detailDocItem}>
                  <Text style={styles.detailDocType}>{doc.docType}</Text>
                  <Text style={styles.detailDocExpiry}>
                    {doc.expiryDate ? `Expires: ${prettyDate(doc.expiryDate)}` : 'No expiry'}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Expenses */}
          <View style={styles.detailSection}>
            <View style={styles.detailSectionHeader}>
              <Text style={styles.detailSectionTitle}>Recent Expenses</Text>
            </View>
            {expensesQuery.data?.length === 0 ? (
              <Text style={styles.detailEmpty}>No expenses recorded</Text>
            ) : (
              expensesQuery.data!.slice(0, 5).map((exp: any) => (
                <View key={exp.id} style={styles.detailDocItem}>
                  <Text style={styles.detailDocType}>{exp.category}</Text>
                  <Text style={styles.detailDocExpiry}>
                    {formatMoney(exp.amount)} • {prettyDate(exp.expenseDate)}
                  </Text>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </Modal>
    )
  }

  // Create Modal - rendered conditionally in JSX
  const renderCreateModal = () => {
    if (!showCreateModal) return null
    return (
      <Modal
        open={true}
        title="Add Vehicle"
        onClose={() => { setShowCreateModal(false); resetForm(); }}
        footer={
          <>
            <Button variant="ghost" onPress={() => { setShowCreateModal(false); resetForm(); }} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" onPress={handleCreateSubmit} loading={isSubmitting}>
              Create Vehicle
            </Button>
          </>
        }
      >
        <ScrollView contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
          {formError && (
            <View style={styles.formError}>
              <Text style={styles.formErrorText}>{formError}</Text>
            </View>
          )}
          <Input
            label="Registration Number"
            placeholder="MH 12 AB 1234"
            value={formRegNo}
            onChangeText={(v: string) => setFormRegNo(v.toUpperCase())}
            autoCapitalize="characters"
          />
          <Input
            label="Type"
            placeholder="Truck / Trailer / Tipper / etc."
            value={formType}
            onChangeText={setFormType}
            autoCapitalize="words"
          />
          <Input
            label="Make/Model"
            placeholder="Tata LPT 2518"
            value={formMakeModel}
            onChangeText={setFormMakeModel}
            autoCapitalize="words"
          />
          <Input
            label="Capacity (tons)"
            placeholder="25"
            value={formCapacity}
            onChangeText={setFormCapacity}
            keyboardType="decimal-pad"
          />
          <OptionSelect
            label="Status"
            value={formStatus}
            onChange={(v) => setFormStatus(v as VehicleStatus)}
            options={STATUS_OPTIONS.filter(o => o.value)}
            placeholder="Select status"
          />
        </ScrollView>
      </Modal>
    )
  }

  // Edit Modal - rendered conditionally in JSX
  const renderEditModal = () => {
    if (!showEditModal) return null
    return (
      <Modal
        open={true}
        title="Edit Vehicle"
        onClose={() => { setShowEditModal(false); resetForm(); }}
        footer={
          <>
            <Button variant="ghost" onPress={() => { setShowEditModal(false); resetForm(); }} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" onPress={handleEditSubmit} loading={isSubmitting}>
              Save Changes
            </Button>
          </>
        }
      >
        <ScrollView contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
          {formError && (
            <View style={styles.formError}>
              <Text style={styles.formErrorText}>{formError}</Text>
            </View>
          )}
          <Input
            label="Registration Number"
            placeholder="MH 12 AB 1234"
            value={formRegNo}
            onChangeText={(v: string) => setFormRegNo(v.toUpperCase())}
            autoCapitalize="characters"
            disabled
          />
          <Input
            label="Type"
            placeholder="Truck / Trailer / Tipper / etc."
            value={formType}
            onChangeText={setFormType}
            autoCapitalize="words"
            disabled
          />
          <Input
            label="Make/Model"
            placeholder="Tata LPT 2518"
            value={formMakeModel}
            onChangeText={setFormMakeModel}
            autoCapitalize="words"
          />
          <Input
            label="Capacity (tons)"
            placeholder="25"
            value={formCapacity}
            onChangeText={setFormCapacity}
            keyboardType="decimal-pad"
          />
          <OptionSelect
            label="Status"
            value={formStatus}
            onChange={(v) => setFormStatus(v as VehicleStatus)}
            options={STATUS_OPTIONS.filter(o => o.value)}
            placeholder="Select status"
          />
        </ScrollView>
      </Modal>
    )
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Vehicles"
        description={`${vehicles.length} vehicle${vehicles.length !== 1 ? 's' : ''}`}
        actions={canManage && (
          <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
            <Ionicons name="add" size={18} color={Colors.surface} />
            Add Vehicle
          </Button>
        )}
      />

      {/* Search and Filter */}
      <Card style={styles.filterCard}>
        <Input
          label="Search"
          placeholder="Search by reg no, make/model..."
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

      {/* Vehicle List */}
      {(() => {
        if (filteredVehicles.length === 0) {
          return (
            <Card style={styles.emptyCard}>
              <EmptyState
                title={vehicles.length ? 'No vehicles match' : 'No vehicles yet'}
                description={vehicles.length ? 'Try a different search term or clear the filters.' : 'Add your first vehicle to get started.'}
                action={canManage && (
                  <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
                    Add Vehicle
                  </Button>
                )}
              />
            </Card>
          )
        }
        return (
          <Card style={styles.listCard}>
            {filteredVehicles.map((vehicle) => (
              <TouchableOpacity
                key={vehicle.id}
                style={styles.listItem}
                onPress={() => setSelectedVehicleId(vehicle.id)}
                activeOpacity={0.85}
              >
                <View style={styles.listItemLeft}>
                  <View style={styles.vehicleIcon}>
                    <Ionicons name="car-outline" size={24} color={Colors.brand600} />
                  </View>
                  <View style={styles.listItemText}>
                    <View style={styles.listItemHeader}>
                      <Text style={styles.listItemRegNo}>{vehicle.regNo}</Text>
                      <Badge tone={VEHICLE_STATUS_TONE[vehicle.status] ?? 'neutral'}>{vehicle.status}</Badge>
                    </View>
                    <Text style={styles.listItemSubtitle}>{vehicle.makeModel ?? 'Unknown type'} • {vehicle.type}</Text>
                    {vehicle.capacityTons && (
                      <Text style={styles.listItemCapacity}>{vehicle.capacityTons} tons capacity</Text>
                    )}
                    {vehicle.currentDriverId && (
                      <Text style={styles.listItemDriver}>Assigned to driver</Text>
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
              </TouchableOpacity>
            ))}
          </Card>
        )
      })()}

      {/* Create Modal */}
      {renderCreateModal()}

      {/* Edit Modal */}
      {renderEditModal()}

      {/* Vehicle Detail Modal */}
      {renderVehicleDetailModal()}
    </ScrollView>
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
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  vehicleIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.brand50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listItemText: {
    flex: 1,
  },
  listItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  listItemRegNo: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink900,
    fontFamily: 'monospace',
  },
  listItemSubtitle: {
    fontSize: 13,
    color: Colors.ink500,
    marginTop: 2,
  },
  listItemCapacity: {
    fontSize: 12,
    color: Colors.ink400,
    marginTop: 1,
  },
  listItemDriver: {
    fontSize: 12,
    color: Colors.info,
    marginTop: 1,
  },

  // Detail Modal
  detailModalContent: {
    padding: Spacing.md,
    paddingBottom: 100,
  },
  detailSection: {
    marginBottom: Spacing.lg,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  detailValue: {
    fontSize: 16,
    color: Colors.ink900,
  },
  detailBadge: {
    alignSelf: 'flex-start',
  },
  detailSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  detailSectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink900,
  },
  detailDocItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  detailDocType: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  detailDocExpiry: {
    fontSize: 13,
    color: Colors.ink500,
  },
  detailEmpty: {
    fontSize: 14,
    color: Colors.ink400,
    fontStyle: 'italic',
  },

  // Form Modal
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
})