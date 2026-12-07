/**
 * Mobile Compliance page - matches web CompliancePage.tsx
 * Expiring/expired vehicle and driver documents with status badges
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
  SectionTitle,
  VEHICLE_STATUS_TONE,
  DOC_STATUS_TONE,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
} from '@/components/ui'
import { useExpiringVehicleDocuments, useExpiredVehicleDocuments, useExpiringDriverDocuments, useExpiredDriverDocuments, useInvalidateFleet } from '@/lib/queries'
import { prettyDate, formatMoney } from '@/lib/utils'

const DOC_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'FITNESS', label: 'Fitness Certificate' },
  { value: 'PERMIT', label: 'Permit' },
  { value: 'PUCC', label: 'PUC Certificate' },
  { value: 'TAX', label: 'Road Tax' },
  { value: 'DRIVING_LICENSE', label: 'Driving License' },
  { value: 'MEDICAL_CERT', label: 'Medical Certificate' },
]

export default function CompliancePage() {
  const { session } = useAuth()
  const canManage = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(session?.role ?? '')
  const router = useRouter()
  const invalidateFleet = useInvalidateFleet()

  const [tab, setTab] = useState<'expiring' | 'expired' | 'all'>('expiring')
  const [docTypeFilter, setDocTypeFilter] = useState('')
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null)
  const [selectedDocType, setSelectedDocType] = useState<'vehicle' | 'driver' | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)

  // Fetch data
  const expiringVehicleDocsQuery = useExpiringVehicleDocuments(30)
  const expiredVehicleDocsQuery = useExpiredVehicleDocuments()
  const expiringDriverDocsQuery = useExpiringDriverDocuments(30)
  const expiredDriverDocsQuery = useExpiredDriverDocuments()

  const expiringVehicleDocs = expiringVehicleDocsQuery.data ?? []
  const expiredVehicleDocs = expiredVehicleDocsQuery.data ?? []
  const expiringDriverDocs = expiringDriverDocsQuery.data ?? []
  const expiredDriverDocs = expiredDriverDocsQuery.data ?? []

  const isLoading = expiringVehicleDocsQuery.isLoading || expiredVehicleDocsQuery.isLoading || expiringDriverDocsQuery.isLoading || expiredDriverDocsQuery.isLoading

  // Get document icon and color
  const getDocIcon = (type: string): string => {
    const icons: Record<string, string> = {
      RC: 'card-outline',
      INSURANCE: 'shield-outline',
      PERMIT: 'card-outline',
      FITNESS: 'document-text-outline',
      PUC: 'leaf-outline',
      PUCC: 'leaf-outline',
      TAX: 'cash-outline',
      LICENCE: 'id-card-outline',
      DRIVING_LICENSE: 'id-card-outline',
      MEDICAL_CERT: 'document-text-outline',
    }
    return icons[type] || 'document-outline'
  }

  const getDocLabel = (type: string) => {
    const labels: Record<string, string> = {
      RC: 'Registration Certificate',
      INSURANCE: 'Insurance',
      PERMIT: 'Permit',
      FITNESS: 'Fitness Certificate',
      PUC: 'PUC Certificate',
      TAX: 'Road Tax',
      LICENCE: 'Driving License',
    }
    return labels[type] || type
  }

  // Combine and filter documents
  const getFilteredDocs = () => {
    let docs: any[] = []

    if (tab === 'expiring' || tab === 'all') {
      docs = docs.concat(
        expiringVehicleDocs.map(d => ({ ...d, source: 'vehicle', status: 'expiring' as const })),
        expiringDriverDocs.map(d => ({ ...d, source: 'driver', status: 'expiring' as const }))
      )
    }
    if (tab === 'expired' || tab === 'all') {
      docs = docs.concat(
        expiredVehicleDocs.map(d => ({ ...d, source: 'vehicle', status: 'expired' as const })),
        expiredDriverDocs.map(d => ({ ...d, source: 'driver', status: 'expired' as const }))
      )
    }

    if (docTypeFilter) {
      docs = docs.filter(d => d.documentType === docTypeFilter)
    }

    // Sort by expiry date (closest first)
    docs.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())

    return docs
  }

  const filteredDocs = getFilteredDocs()

  const getDaysRemaining = (expiryDate: string) => {
    const expiry = new Date(expiryDate)
    const now = new Date()
    const diffMs = expiry.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const handleUpload = async (docId: string, docType: 'vehicle' | 'driver', fileName: string) => {
    // In a real app, this would use expo-document-picker or expo-image-picker
    Alert.alert('Upload Document', `Upload new ${fileName} document`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Select File', onPress: () => {
        // Placeholder for file picker integration
        Alert.alert('Info', 'File picker would open here. This requires expo-document-picker.')
      }},
    ])
  }

  if (isLoading) return <LoadingState label="Loading compliance data…" />

  const totalExpiring = expiringVehicleDocs.length + expiringDriverDocs.length
  const totalExpired = expiredVehicleDocs.length + expiredDriverDocs.length

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Compliance"
        description={`${totalExpiring} expiring • ${totalExpired} expired`}
      />

      {/* Summary Stats */}
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <View style={styles.statContent}>
            <View style={[styles.statIcon, { backgroundColor: Colors.warningLight }]}>
              <Ionicons name="time-outline" size={24} color={Colors.warning} />
            </View>
            <View>
              <Text style={styles.statValue}>{totalExpiring}</Text>
              <Text style={styles.statLabel}>Expiring Soon</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.statCard}>
          <View style={styles.statContent}>
            <View style={[styles.statIcon, { backgroundColor: Colors.dangerLight }]}>
              <Ionicons name="alert-circle-outline" size={24} color={Colors.danger} />
            </View>
            <View>
              <Text style={styles.statValue}>{totalExpired}</Text>
              <Text style={styles.statLabel}>Expired</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.statCard}>
          <View style={styles.statContent}>
            <View style={[styles.statIcon, { backgroundColor: Colors.infoLight }]}>
              <Ionicons name="car-outline" size={24} color={Colors.brand600} />
            </View>
            <View>
              <Text style={styles.statValue}>{expiringVehicleDocs.length + expiredVehicleDocs.length}</Text>
              <Text style={styles.statLabel}>Vehicle Docs</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.statCard}>
          <View style={styles.statContent}>
            <View style={[styles.statIcon, { backgroundColor: Colors.successLight }]}>
              <Ionicons name="person-outline" size={24} color={Colors.success} />
            </View>
            <View>
              <Text style={styles.statValue}>{expiringDriverDocs.length + expiredDriverDocs.length}</Text>
              <Text style={styles.statLabel}>Driver Docs</Text>
            </View>
          </View>
        </Card>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, tab === 'expiring' && styles.tabActive]}
          onPress={() => setTab('expiring')}
        >
          <Ionicons name="time-outline" size={18} color={tab === 'expiring' ? Colors.brand600 : Colors.ink500} />
          <Text style={[styles.tabText, tab === 'expiring' && styles.tabTextActive]}>Expiring ({totalExpiring})</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'expired' && styles.tabActive]}
          onPress={() => setTab('expired')}
        >
          <Ionicons name="alert-circle-outline" size={18} color={tab === 'expired' ? Colors.brand600 : Colors.ink500} />
          <Text style={[styles.tabText, tab === 'expired' && styles.tabTextActive]}>Expired ({totalExpired})</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'all' && styles.tabActive]}
          onPress={() => setTab('all')}
        >
          <Ionicons name="list-outline" size={18} color={tab === 'all' ? Colors.brand600 : Colors.ink500} />
          <Text style={[styles.tabText, tab === 'all' && styles.tabTextActive]}>All ({totalExpiring + totalExpired})</Text>
        </TouchableOpacity>
      </View>

      {/* Document Type Filter */}
      <Card style={styles.filterCard}>
        <OptionSelect
          value={docTypeFilter}
          onChange={setDocTypeFilter}
          options={DOC_TYPE_OPTIONS}
          placeholder="All Document Types"
        />
      </Card>

      {/* Documents List */}
      {filteredDocs.length === 0 ? (
        <Card style={styles.emptyCard}>
          <EmptyState
            title={
              tab === 'expiring' ? 'No expiring documents' :
              tab === 'expired' ? 'No expired documents' :
              'All documents are up to date'
            }
            description={
              tab === 'expiring' ? 'No documents expiring in the next 30 days.' :
              tab === 'expired' ? 'No expired documents found.' :
              'Great! All compliance documents are current.'
            }
            icon={
              tab === 'expiring' ? <Ionicons name="time-outline" size={48} color={Colors.success} /> :
              tab === 'expired' ? <Ionicons name="alert-circle-outline" size={48} color={Colors.success} /> :
              <Ionicons name="checkmark-circle-outline" size={48} color={Colors.success} />
            }
          />
        </Card>
      ) : (
        <Card style={styles.listCard}>
          {filteredDocs.map((doc) => {
            const daysRemaining = getDaysRemaining(doc.expiryDate)
            const isExpired = doc.status === 'expired'
            const tone = isExpired ? 'danger' : daysRemaining <= 7 ? 'danger' : daysRemaining <= 15 ? 'warning' : 'info'
            const sourceLabel = doc.source === 'vehicle' ? 'Vehicle' : 'Driver'
            const sourceIcon = doc.source === 'vehicle' ? 'car-outline' : 'person-outline'
            const sourceColor = doc.source === 'vehicle' ? Colors.brand600 : Colors.success

            return (
              <TouchableOpacity
                key={`${doc.source}-${doc.id}`}
                style={styles.listItem}
                activeOpacity={0.85}
                onPress={() => {
                  setSelectedDocId(doc.id)
                  setSelectedDocType(doc.source)
                }}
              >
                <View style={styles.listItemLeft}>
                  <View style={[
                    styles.docIcon,
                    { backgroundColor: isExpired ? Colors.dangerLight : daysRemaining <= 15 ? Colors.warningLight : Colors.infoLight }
                  ]}>
                    <Ionicons name={getDocIcon(doc.documentType) as any} size={24} color={isExpired ? Colors.danger : daysRemaining <= 15 ? Colors.warning : Colors.brand600} />
                  </View>
                  <View style={styles.listItemText}>
                    <View style={styles.listItemHeader}>
                      <Text style={styles.listItemTitle}>{getDocLabel(doc.documentType)}</Text>
                      <Badge tone={isExpired ? 'danger' : daysRemaining <= 7 ? 'danger' : daysRemaining <= 15 ? 'warning' : 'info'}>
                        {isExpired ? 'Expired' : `${daysRemaining}d left`}
                      </Badge>
                    </View>
                    <View style={styles.listItemMeta}>
                      <Text style={styles.listItemSubtitle}>{doc.vehicle?.regNo || doc.driver?.name || 'Unknown'}</Text>
                      <View style={styles.sourceBadge}>
                        <Ionicons name={sourceIcon} size={12} color={sourceColor} />
                        <Text style={{ color: sourceColor, fontSize: 11, fontWeight: '500' }}>{sourceLabel}</Text>
                      </View>
                    </View>
                    <View style={styles.listItemExpiry}>
                      <Ionicons name={isExpired ? 'calendar-outline' : 'calendar-outline'} size={14} color={isExpired ? Colors.danger : Colors.ink400} />
                      <Text style={{ color: isExpired ? Colors.danger : Colors.ink600, fontSize: 13, fontWeight: '500' }}>
                        {isExpired ? `Expired on ${prettyDate(doc.expiryDate)}` : `Expires ${prettyDate(doc.expiryDate)}`}
                      </Text>
                      {doc.issuedDate && (
                        <Text style={styles.listItemIssued}>Issued: {prettyDate(doc.issuedDate)}</Text>
                      )}
                    </View>
                    {doc.fileUrl && (
                      <View style={styles.fileIndicator}>
                        <Ionicons name="document-attach-outline" size={12} color={Colors.success} />
                        <Text style={styles.fileIndicatorText}>File attached</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.listItemActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={(e: any) => {
                      e.stopPropagation()
                      handleUpload(doc.id, doc.source, getDocLabel(doc.documentType))
                    }}
                  >
                    <Ionicons name="cloud-upload-outline" size={20} color={Colors.brand600} />
                  </TouchableOpacity>
                  <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
                </View>
              </TouchableOpacity>
            )
          })}
        </Card>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    padding: Spacing.md,
  },
  statContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.ink900,
    lineHeight: 28,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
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
    fontSize: 12,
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
  docIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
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
  listItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink900,
  },
  listItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: 4,
  },
  listItemSubtitle: {
    fontSize: 13,
    color: Colors.ink600,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: Colors.ink100,
    borderRadius: BorderRadius.sm,
  },
  listItemExpiry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  listItemIssued: {
    fontSize: 11,
    color: Colors.ink400,
    marginTop: 2,
  },
  fileIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  fileIndicatorText: {
    fontSize: 11,
    color: Colors.success,
    fontWeight: '500',
  },
  listItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  actionButton: {
    padding: Spacing.xs,
  },
})