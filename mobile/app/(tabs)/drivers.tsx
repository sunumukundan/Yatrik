/**
 * Mobile Drivers page - matches web DriversPage.tsx
 * Driver roster with licence expiry highlighting, create/edit modals
 */

import { useState, useCallback } from 'react'
import { View, Text, ScrollView, StyleSheet, Alert, TouchableOpacity } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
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
  DRIVER_STATUS_TONE,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
} from '@/components/ui'
import { useDrivers, useInvalidateFleet } from '@/lib/queries'
import { prettyDate, generateClientRef } from '@/lib/utils'

type DriverStatus = 'ACTIVE' | 'ON_TRIP' | 'INACTIVE'

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_TRIP', label: 'On Trip' },
  { value: 'INACTIVE', label: 'Inactive' },
]

export default function DriversPage() {
  const { session } = useAuth()
  const canManage = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(session?.role ?? '')
  const router = useRouter()
  const invalidateFleet = useInvalidateFleet()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  // Form state
  const [formName, setFormName] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formLicenceNo, setFormLicenceNo] = useState('')
  const [formLicenceExpiry, setFormLicenceExpiry] = useState('')
  const [formStatus, setFormStatus] = useState<DriverStatus>('ACTIVE')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch drivers
  const driversQuery = useDrivers()
  const drivers = driversQuery.data ?? []
  const isLoading = driversQuery.isLoading

  const filteredDrivers = drivers.filter((d) => {
    if (statusFilter && d.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return d.name.toLowerCase().includes(q) || d.phone.toLowerCase().includes(q) || (d.licenceNo?.toLowerCase().includes(q) ?? false)
  })

  // Check licence expiry (30 days warning)
  const getLicenceStatus = (expiry: string | null) => {
    if (!expiry) return { status: 'unknown', days: null }
    const expiryDate = new Date(expiry)
    const now = new Date()
    const diffMs = expiryDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
    if (diffDays < 0) return { status: 'expired', days: diffDays }
    if (diffDays <= 30) return { status: 'expiring', days: diffDays }
    return { status: 'valid', days: diffDays }
  }

  const handleCreateSubmit = async () => {
    if (!formName.trim() || !formPhone.trim()) {
      setFormError('Name and phone are required')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      await fetch('/drivers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName.trim(),
          phone: formPhone.trim(),
          licenceNo: formLicenceNo.trim() || null,
          licenceExpiry: formLicenceExpiry || null,
          assignedFleetId: '', // Would come from session
        }),
      })
      setShowCreateModal(false)
      resetForm()
      invalidateFleet()
    } catch (err: any) {
      setFormError(err.message || 'Failed to create driver')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditSubmit = async () => {
    if (!selectedDriverId) return
    setIsSubmitting(true)
    setFormError(null)
    try {
      const body: any = {}
      if (formName) body.name = formName
      if (formPhone) body.phone = formPhone
      if (formLicenceNo) body.licenceNo = formLicenceNo
      if (formLicenceExpiry) body.licenceExpiry = formLicenceExpiry
      if (formStatus) body.status = formStatus

      await fetch(`/drivers/${selectedDriverId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      setShowEditModal(false)
      resetForm()
      invalidateFleet()
      setSelectedDriverId(null)
    } catch (err: any) {
      setFormError(err.message || 'Failed to update driver')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormName('')
    setFormPhone('')
    setFormLicenceNo('')
    setFormLicenceExpiry('')
    setFormStatus('ACTIVE')
    setFormError(null)
  }

  const openEditModal = (driver: any) => {
    setFormName(driver.name)
    setFormPhone(driver.phone)
    setFormLicenceNo(driver.licenceNo ?? '')
    setFormLicenceExpiry(driver.licenceExpiry ?? '')
    setFormStatus(driver.status)
    setShowEditModal(true)
  }

  if (isLoading) return <LoadingState label="Loading drivers…" />

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Drivers"
        description={`${drivers.length} driver${drivers.length !== 1 ? 's' : ''}`}
        actions={canManage && (
          <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
            <Ionicons name="add" size={18} color={Colors.surface} />
            Add Driver
          </Button>
        )}
      />

      {/* Search and Filter */}
      <Card style={styles.filterCard}>
        <Input
          label="Search"
          placeholder="Search by name, phone, licence..."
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

      {/* Driver List */}
      {filteredDrivers.length === 0 ? (
        <Card style={styles.emptyCard}>
          <EmptyState
            title={drivers.length ? 'No drivers match' : 'No drivers yet'}
            description={drivers.length ? 'Try a different search term or clear the filters.' : 'Add your first driver to get started.'}
            action={canManage && (
              <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
                Add Driver
              </Button>
            )}
          />
        </Card>
      ) : (
        <Card style={styles.listCard}>
          {filteredDrivers.map((driver) => {
            const licenceInfo = getLicenceStatus(driver.licenceExpiry)
            return (
              <TouchableOpacity
                key={driver.id}
                style={styles.listItem}
                onPress={() => setSelectedDriverId(driver.id)}
                activeOpacity={0.85}
              >
                <View style={styles.listItemLeft}>
                  <View style={styles.driverIcon}>
                    <Ionicons name="person-outline" size={24} color={Colors.brand600} />
                  </View>
                  <View style={styles.listItemText}>
                    <View style={styles.listItemHeader}>
                      <Text style={styles.listItemName}>{driver.name}</Text>
                      <Badge tone={DRIVER_STATUS_TONE[driver.status] ?? 'neutral'}>{driver.status}</Badge>
                    </View>
                    <Text style={styles.listItemSubtitle}>{driver.phone}</Text>
                    {driver.licenceNo && (
                      <Text style={styles.listItemLicence}>Licence: {driver.licenceNo}</Text>
                    )}
                    {driver.licenceExpiry && (
                      <View style={styles.licenceExpiryRow}>
                        <Ionicons
                          name={
                            licenceInfo.status === 'expired' ? 'alert-circle-outline' :
                            licenceInfo.status === 'expiring' ? 'time-outline' : 'checkmark-circle-outline'
                          }
                          size={14}
                          color={
                            licenceInfo.status === 'expired' ? Colors.danger :
                            licenceInfo.status === 'expiring' ? Colors.warning : Colors.success
                          }
                        />
                        <Text style={[
                          styles.listItemExpiry,
                          licenceInfo.status === 'expired' && styles.expiryExpired,
                          licenceInfo.status === 'expiring' && styles.expiryExpiring,
                        ]}>
                          {licenceInfo.status === 'expired' ? `Expired ${Math.abs(licenceInfo.days!)} days ago` :
                           licenceInfo.status === 'expiring' ? `Expires in ${licenceInfo.days} days` :
                           `Valid`}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
              </TouchableOpacity>
            )
          })}
        </Card>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <DriverFormModal
          title="Add Driver"
          name={formName}
          setName={setFormName}
          phone={formPhone}
          setPhone={setFormPhone}
          licenceNo={formLicenceNo}
          setLicenceNo={setFormLicenceNo}
          licenceExpiry={formLicenceExpiry}
          setLicenceExpiry={setFormLicenceExpiry}
          status={formStatus}
          setStatus={setFormStatus}
          error={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleCreateSubmit}
          onClose={() => { setShowCreateModal(false); resetForm(); }}
          isEdit={false}
        />
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <DriverFormModal
          title="Edit Driver"
          name={formName}
          setName={setFormName}
          phone={formPhone}
          setPhone={setFormPhone}
          licenceNo={formLicenceNo}
          setLicenceNo={setFormLicenceNo}
          licenceExpiry={formLicenceExpiry}
          setLicenceExpiry={setFormLicenceExpiry}
          status={formStatus}
          setStatus={setFormStatus}
          error={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleEditSubmit}
          onClose={() => { setShowEditModal(false); resetForm(); }}
          isEdit={true}
        />
      )}
    </ScrollView>
  )
}

function DriverFormModal({ title, name, setName, phone, setPhone, licenceNo, setLicenceNo, licenceExpiry, setLicenceExpiry, status, setStatus, error, isSubmitting, onSubmit, onClose, isEdit }: any) {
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
        <Input
          label="Full Name"
          placeholder="Rajesh Kumar"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          autoComplete="name"
        />
        <Input
          label="Phone Number"
          placeholder="+91 98765 43210"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        <Input
          label="Licence Number"
          placeholder="MH12 20200012345"
          value={licenceNo}
          onChangeText={setLicenceNo}
          autoCapitalize="characters"
        />
        <Input
          label="Licence Expiry"
          placeholder="YYYY-MM-DD"
          value={licenceExpiry}
          onChangeText={setLicenceExpiry}
          keyboardType="date-pad"
          hint="Optional"
        />
        {!isEdit && (
          <OptionSelect
            label="Status"
            value={status}
            onChange={(v) => setStatus(v as DriverStatus)}
            options={STATUS_OPTIONS.filter(o => o.value)}
            placeholder="Select status"
          />
        )}
        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            {isEdit ? 'Save Changes' : 'Create Driver'}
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
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  driverIcon: {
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
  listItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink900,
  },
  listItemSubtitle: {
    fontSize: 13,
    color: Colors.ink500,
    marginTop: 2,
  },
  listItemLicence: {
    fontSize: 12,
    color: Colors.ink400,
    marginTop: 1,
    fontFamily: 'monospace',
  },
  licenceExpiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  listItemExpiry: {
    fontSize: 12,
  },
  expiryExpired: {
    color: Colors.danger,
    fontWeight: '500',
  },
  expiryExpiring: {
    color: Colors.warning,
    fontWeight: '500',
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
})