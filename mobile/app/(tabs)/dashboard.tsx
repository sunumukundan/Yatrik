/**
 * Mobile Dashboard page - role-based rendering matching web DashboardPage.tsx
 * Five different views: SUPER_ADMIN, ADMIN, FLEET_OWNER, DRIVER, ACCOUNTANT
 */

import { useState, useMemo } from 'react'
import { View, Text, ScrollView, RefreshControl, StyleSheet, TouchableOpacity } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import {
  PageHeader,
  StatTile,
  Card,
  Badge,
  Button,
  LoadingState,
  EmptyState,
  SectionTitle,
  VEHICLE_STATUS_TONE,
  TRIP_STATUS_TONE,
  DRIVER_STATUS_TONE,
  WORK_ORDER_STATUS_TONE,
  ORG_STATUS_TONE,
  USER_ROLE_TONE,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
  Input,
} from '@/components/ui'
import { useFleetSummary, useDueReminders, useDueSoonMaintenance, useOpenWorkOrders, useExpiringVehicleDocuments, useExpiredVehicleDocuments, useExpiringDriverDocuments, useExpiredDriverDocuments, usePlatformDashboard } from '@/lib/queries'
import { prettyDate } from '@/lib/utils'
import type { TextStyle } from 'react-native'

export default function DashboardPage() {
  const { session } = useAuth()
  const role = session?.role ?? 'ADMIN'
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)

  // Fetch data based on role
  const fleetSummary = useFleetSummary()
  const dueReminders = useDueReminders(7)
  const dueMaintenance = useDueSoonMaintenance(30)
  const openWorkOrders = useOpenWorkOrders()
  const expiringVehicleDocs = useExpiringVehicleDocuments(30)
  const expiredVehicleDocs = useExpiredVehicleDocuments()
  const expiringDriverDocs = useExpiringDriverDocuments(30)
  const expiredDriverDocs = useExpiredDriverDocuments()
  const platformDashboard = usePlatformDashboard()

  const onRefresh = () => {
    setRefreshing(true)
    // React Query will refetch automatically on focus
    setTimeout(() => setRefreshing(false), 1000)
  }

  // Check if any data is loading
  const isLoading = fleetSummary.isLoading || dueReminders.isLoading || dueMaintenance.isLoading

  if (isLoading) {
    return <LoadingState label="Loading dashboard…" />
  }

  const renderDashboard = () => {
    switch (role) {
      case 'SUPER_ADMIN':
        return renderSuperAdminDashboard()
      case 'ADMIN':
        return renderAdminDashboard()
      case 'FLEET_OWNER':
        return renderFleetOwnerDashboard()
      case 'DRIVER':
        return renderDriverDashboard()
      case 'ACCOUNTANT':
        return renderAccountantDashboard()
      default:
        return renderAdminDashboard()
    }
  }

  function renderSuperAdminDashboard() {
    const data = platformDashboard.data
    if (!data) return <EmptyState title="No platform data" description="Unable to load platform metrics" />

    return (
      <View>
        {/* Platform metrics */}
        <View style={styles.statsGrid}>
          <StatTile
            label="Total Organisations"
            value={data.totalOrganisations}
            sub={`${data.activeOrganisations} active`}
            tone="info"
            icon={<Ionicons name="business-outline" size={24} color={Colors.brand600} />}
          />
          <StatTile
            label="Total Users"
            value={data.totalUsers}
            sub={`${data.activeUsers} active`}
            tone="success"
            icon={<Ionicons name="people-outline" size={24} color={Colors.success} />}
          />
          <StatTile
            label="Trial Orgs"
            value={data.trialOrganisations}
            sub={`${data.graceOrganisations} in grace`}
            tone="warning"
            icon={<Ionicons name="time-outline" size={24} color={Colors.warning} />}
          />
          <StatTile
            label="Suspended"
            value={data.suspendedOrganisations}
            tone="danger"
            icon={<Ionicons name="ban-outline" size={24} color={Colors.danger} />}
          />
        </View>

        {/* Plan distribution */}
        {data.planDistribution && Object.keys(data.planDistribution).length > 0 && (
          <View style={styles.section}>
            <SectionTitle children="Plan Distribution" />
            <Card style={styles.cardList}>
              {Object.entries(data.planDistribution).map(([plan, count]) => (
                <View key={plan} style={styles.listItem}>
                  <View style={styles.listItemContent}>
                    <Text style={styles.listItemTitle}>{plan}</Text>
                    <Badge tone={PLAN_TONE[plan] ?? 'neutral'}>{count}</Badge>
                  </View>
                </View>
              ))}
            </Card>
          </View>
        )}

        {/* Recent organisations */}
        {data.recentOrganisations && data.recentOrganisations.length > 0 && (
          <View style={styles.section}>
            <SectionTitle children="Recent Organisations" />
            <Card style={styles.cardList}>
              {data.recentOrganisations.slice(0, 5).map((org) => (
                <View key={org.id} style={styles.listItem}>
                  <View style={styles.listItemContent}>
                    <Text style={styles.listItemTitle}>{org.name}</Text>
                    <Text style={styles.listItemSubtitle}>{org.status} • {org.plan} • {prettyDate(org.createdAt)}</Text>
                  </View>
                  <Badge tone={ORG_STATUS_TONE[org.status] ?? 'neutral'}>{org.status}</Badge>
                </View>
              ))}
            </Card>
          </View>
        )}
      </View>
    )
  }

  function renderAdminDashboard() {
    const summary = fleetSummary.data
    if (!summary) return <EmptyState title="No fleet data" description="Start by adding vehicles and drivers" />

    return (
      <View>
        {/* Fleet summary stats */}
        <View style={styles.statsGrid}>
          <StatTile
            label="Total Vehicles"
            value={summary.totalVehicles}
            sub={`${summary.activeVehicles} active • ${summary.idleVehicles} idle`}
            tone="info"
            icon={<Ionicons name="car-outline" size={24} color={Colors.brand600} />}
          />
          <StatTile
            label="Total Drivers"
            value={summary.totalDrivers}
            sub={`${summary.availableDrivers} available • ${summary.driversOnTrip} on trip`}
            tone="success"
            icon={<Ionicons name="people-outline" size={24} color={Colors.success} />}
          />
          <StatTile
            label="Open Work Orders"
            value={summary.openWorkOrders}
            tone="danger"
            icon={<Ionicons name="construct-outline" size={24} color={Colors.danger} />}
          />
          <StatTile
            label="Services Due Soon"
            value={summary.servicesDueSoon}
            tone="warning"
            icon={<Ionicons name="time-outline" size={24} color={Colors.warning} />}
          />
        </View>

        {/* Attention cards */}
        <View style={styles.section}>
          <SectionTitle
            children="Attention Needed"
            action={
              <Link href="/(tabs)/compliance">
                <Button variant="ghost" style={styles.smallButton}>
                  View All
                </Button>
              </Link>
            }
          />

          {renderAttentionCard('Expiring Vehicle Docs', expiringVehicleDocs.data?.length ?? 0, 'warning', '/(tabs)/compliance', 'car-outline', router)}
          {renderAttentionCard('Expired Vehicle Docs', expiredVehicleDocs.data?.length ?? 0, 'danger', '/(tabs)/compliance', 'car-outline', router)}
          {renderAttentionCard('Expiring Driver Docs', expiringDriverDocs.data?.length ?? 0, 'warning', '/(tabs)/compliance', 'person-outline', router)}
          {renderAttentionCard('Expired Driver Docs', expiredDriverDocs.data?.length ?? 0, 'danger', '/(tabs)/compliance', 'person-outline', router)}
          {renderAttentionCard('Services Due Soon', dueMaintenance.data?.length ?? 0, 'warning', '/(tabs)/maintenance', 'construct-outline', router)}
          {renderAttentionCard('Open Work Orders', openWorkOrders.data?.length ?? 0, 'danger', '/(tabs)/maintenance', 'construct-outline', router)}
          {renderAttentionCard('Payment Reminders Due', dueReminders.data?.length ?? 0, 'info', '/(tabs)/ledger', 'cash-outline', router)}
        </View>
      </View>
    )
  }

  function renderFleetOwnerDashboard() {
    const summary = fleetSummary.data
    if (!summary) return <EmptyState title="No fleet data" description="Start by adding vehicles and drivers" />

    return (
      <View>
        <View style={styles.statsGrid}>
          <StatTile
            label="My Vehicles"
            value={summary.totalVehicles}
            sub={`${summary.activeVehicles} active • ${summary.idleVehicles} idle`}
            tone="info"
            icon={<Ionicons name="car-outline" size={24} color={Colors.brand600} />}
          />
          <StatTile
            label="My Drivers"
            value={summary.totalDrivers}
            sub={`${summary.availableDrivers} available • ${summary.driversOnTrip} on trip`}
            tone="success"
            icon={<Ionicons name="people-outline" size={24} color={Colors.success} />}
          />
          <StatTile
            label="Open Work Orders"
            value={summary.openWorkOrders}
            tone="danger"
            icon={<Ionicons name="construct-outline" size={24} color={Colors.danger} />}
          />
          <StatTile
            label="Services Due Soon"
            value={summary.servicesDueSoon}
            tone="warning"
            icon={<Ionicons name="time-outline" size={24} color={Colors.warning} />}
          />
        </View>

        <View style={styles.section}>
          <SectionTitle
            children="Attention Needed"
            action={
              <Link href="/(tabs)/maintenance">
                <Button variant="ghost" style={styles.smallButton}>
                  View All
                </Button>
              </Link>
            }
          />

          {renderAttentionCard('Services Due Soon', dueMaintenance.data?.length ?? 0, 'warning', '/(tabs)/maintenance', 'construct-outline', router)}
          {renderAttentionCard('Open Work Orders', openWorkOrders.data?.length ?? 0, 'danger', '/(tabs)/maintenance', 'construct-outline', router)}
          {renderAttentionCard('Expiring Vehicle Docs', expiringVehicleDocs.data?.length ?? 0, 'warning', '/(tabs)/compliance', 'car-outline', router)}
          {renderAttentionCard('Expiring Driver Docs', expiringDriverDocs.data?.length ?? 0, 'warning', '/(tabs)/compliance', 'person-outline', router)}
        </View>
      </View>
    )
  }

  function renderDriverDashboard() {
    // Driver-specific view - simplified
    return (
      <View>
        <View style={styles.statsGrid}>
          <StatTile
            label="Active Trips"
            value={0}
            sub="No active trips"
            tone="info"
            icon={<Ionicons name="list-outline" size={24} color={Colors.brand600} />}
          />
          <StatTile
            label="Completed This Month"
            value={0}
            tone="success"
            icon={<Ionicons name="checkmark-circle-outline" size={24} color={Colors.success} />}
          />
          <StatTile
            label="Pending Expenses"
            value={0}
            tone="warning"
            icon={<Ionicons name="receipt-outline" size={24} color={Colors.warning} />}
          />
          <StatTile
            label="License Expiry"
            value={30}
            sub="days remaining"
            tone="warning"
            icon={<Ionicons name="id-card-outline" size={24} color={Colors.warning} />}
          />
        </View>

        <View style={styles.section}>
          <SectionTitle children="Your Trips" />
          <EmptyState
            title="No active trips"
            description="Trips assigned to you will appear here"
            action={
              <Link href="/(tabs)/trips">
                <Button variant="primary">View All Trips</Button>
              </Link>
            }
          />
        </View>
      </View>
    )
  }

  function renderAccountantDashboard() {
    const summary = fleetSummary.data
    const reminders = dueReminders.data

    return (
      <View>
        <View style={styles.statsGrid}>
          <StatTile
            label="Outstanding Receivables"
            value="₹0"
            sub={`${reminders?.length ?? 0} reminders due`}
            tone="danger"
            icon={<Ionicons name="cash-outline" size={24} color={Colors.danger} />}
          />
          <StatTile
            label="This Month Revenue"
            value="₹0"
            tone="success"
            icon={<Ionicons name="cash-outline" size={24} color={Colors.success} />}
          />
          <StatTile
            label="Pending Entries"
            value={0}
            tone="warning"
            icon={<Ionicons name="document-text-outline" size={24} color={Colors.warning} />}
          />
          <StatTile
            label="Parties"
            value={0}
            tone="info"
            icon={<Ionicons name="people-outline" size={24} color={Colors.brand600} />}
          />
        </View>

        <View style={styles.section}>
          <SectionTitle
            children="Payment Reminders Due"
            action={
              <Link href="/(tabs)/ledger">
                <Button variant="ghost" style={styles.smallButton}>
                  View All
                </Button>
              </Link>
            }
          />

          {renderAttentionCard('Reminders Due This Week', reminders?.length ?? 0, 'info', '/(tabs)/ledger', 'cash-outline', router)}

          <SectionTitle children="Quick Actions" />
          <View style={styles.quickActions}>
            <Link href="/(tabs)/ledger">
              <View style={styles.quickAction}>
                <Ionicons name="cash-outline" size={28} color={Colors.brand600} />
                <Text style={styles.quickActionText}>Manage Ledger</Text>
              </View>
            </Link>
            <Link href="/(tabs)/reports">
              <View style={styles.quickAction}>
                <Ionicons name="bar-chart-outline" size={28} color={Colors.success} />
                <Text style={styles.quickActionText}>View Reports</Text>
              </View>
            </Link>
            <Link href="/(tabs)/ledger">
              <View style={styles.quickAction}>
                <Ionicons name="send-outline" size={28} color={Colors.warning} />
                <Text style={styles.quickActionText}>Send Reminders</Text>
              </View>
            </Link>
          </View>
        </View>
      </View>
    )
  }

  function renderAttentionCard(title: string, count: number, tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info', href: string, iconName: string, router: ReturnType<typeof useRouter>) {
    if (count === 0) return null

    const IconComponent = iconName.startsWith('car') || iconName.startsWith('person') ? Ionicons :
                          iconName.startsWith('construct') ? MaterialIcons :
                          iconName.startsWith('cash') ? Ionicons : Ionicons

    return (
      <TouchableOpacity key={title} onPress={() => router.push(href as any)}>
        <Card style={styles.attentionCard}>
          <View style={styles.attentionCardContent}>
            <View style={[styles.attentionIcon, { backgroundColor: TONE_BG[tone] }]}>
              <IconComponent name={iconName as any} size={20} color={TONE_COLOR[tone]} />
            </View>
            <View style={styles.attentionText}>
              <Text style={styles.attentionTitle}>{title}</Text>
              <Text style={styles.attentionCount}>{count} item{count !== 1 ? 's' : ''} need attention</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
        </Card>
      </TouchableOpacity>
    )
  }

  return (
    <ScrollView
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <PageHeader
        title="Dashboard"
        description={session?.role ? `${session.role.charAt(0) + session.role.slice(1).toLowerCase()} view` : 'Welcome back'}
      />
      {renderDashboard()}
    </ScrollView>
  )
}

// Tone colors for attention cards
type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

const TONE_COLOR: Record<Tone, string> = {
  neutral: Colors.ink700,
  success: Colors.success,
  warning: Colors.warning,
  danger: Colors.danger,
  info: Colors.brand600,
}

const TONE_BG: Record<Tone, string> = {
  neutral: Colors.ink100,
  success: Colors.successLight,
  warning: Colors.warningLight,
  danger: Colors.dangerLight,
  info: Colors.infoLight,
}

const PLAN_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  FREE: 'neutral',
  STARTER: 'info',
  GROWTH: 'warning',
  ENTERPRISE: 'success',
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  section: {
    marginTop: Spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  cardList: {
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
  listItemContent: {
    flex: 1,
  },
  listItemTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.ink900,
  },
  listItemSubtitle: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
  },
  attentionCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  attentionCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  attentionIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  attentionText: {
    flex: 1,
  },
  attentionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  attentionCount: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  quickAction: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.ink50,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.ink200,
  },
  quickActionText: {
    marginTop: Spacing.xs,
    fontSize: 12,
    fontWeight: '500',
    color: Colors.ink700,
    textAlign: 'center',
  },
  smallButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
})