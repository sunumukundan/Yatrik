/**
 * Mobile Profile page - shows user account info including role
 */

import { useState } from 'react'
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons, MaterialIcons } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import {
  PageHeader,
  Card,
  Badge,
  Button,
  LoadingState,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
  USER_ROLE_TONE,
  ORG_STATUS_TONE,
} from '@/components/ui'

export default function ProfilePage() {
  const { session, logout } = useAuth()
  const router = useRouter()

  const roleTone = USER_ROLE_TONE[session?.role ?? 'ADMIN'] ?? 'neutral'
  const orgStatusTone = ORG_STATUS_TONE[session?.orgStatus ?? 'ACTIVE'] ?? 'neutral'

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ])
  }

  if (!session) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <PageHeader title="Profile" description="Please sign in" />
        <Card style={styles.card}>
          <LoadingState label="Loading…" />
        </Card>
      </ScrollView>
    )
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Profile"
        description="Your account information"
      />

      {/* Account Info Card */}
      <Card style={styles.card}>
        <View style={styles.profileHeader}>
          <View style={[
            styles.avatar,
            { backgroundColor: USER_ROLE_COLORS[session.role]?.bg || Colors.brand50 }
          ]}>
            <Text style={[
              styles.avatarText,
              { color: USER_ROLE_COLORS[session.role]?.color || Colors.brand600 }
            ]}>
              {session.role.charAt(0)}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {session.role.charAt(0) + session.role.slice(1).toLowerCase().replace('_', ' ')}
            </Text>
            <View style={styles.roleContainer}>
              <Badge tone={roleTone}>{session.role}</Badge>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* User Details */}
        <View style={styles.detailsSection}>
          <DetailRow
            label="User ID"
            value={session.userId}
            icon="id-card-outline"
          />
          <DetailRow
            label="Organisation ID"
            value={session.organisationId ? session.organisationId.slice(0, 8) + '...' : '—'}
            icon="business-outline"
          />
          {session.assignedFleetId && (
            <DetailRow
              label="Assigned Fleet"
              value={session.assignedFleetId.slice(0, 8) + '...'}
              icon="truck-outline"
            />
          )}
          <DetailRow
            label="Organisation Status"
            value={session.orgStatus ? session.orgStatus.charAt(0) + session.orgStatus.slice(1).toLowerCase() : 'Active'}
            icon="shield-checkmark-outline"
            badgeTone={orgStatusTone}
          />
          <DetailRow
            label="License Seat"
            value={session.licenseSeatActive ? 'Active' : 'Inactive'}
            icon={session.licenseSeatActive ? 'checkmark-circle-outline' : 'close-circle-outline'}
            badgeTone={session.licenseSeatActive ? 'success' : 'danger'}
          />
        </View>
      </Card>

      {/* Permissions Card */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Access & Permissions</Text>
        <View style={styles.detailsSection}>
          <DetailRow
            label="Can manage vehicles"
            value={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(session.role) ? 'Yes' : 'No'}
            icon="car-outline"
            isBoolean
          />
          <DetailRow
            label="Can manage drivers"
            value={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'].includes(session.role) ? 'Yes' : 'No'}
            icon="people-outline"
            isBoolean
          />
          <DetailRow
            label="Can access ledger"
            value={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'].includes(session.role) ? 'Yes' : 'No'}
            icon="wallet-outline"
            isBoolean
          />
          <DetailRow
            label="Can view reports"
            value={['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'].includes(session.role) ? 'Yes' : 'No'}
            icon="bar-chart-outline"
            isBoolean
          />
          <DetailRow
            label="Can manage users"
            value={['SUPER_ADMIN', 'ADMIN'].includes(session.role) ? 'Yes' : 'No'}
            icon="person-outline"
            isBoolean
          />
          <DetailRow
            label="Platform admin"
            value={session.role === 'SUPER_ADMIN' ? 'Yes' : 'No'}
            icon="construct-outline"
            isBoolean
          />
        </View>
      </Card>

      {/* Sign Out Button */}
      <Card style={styles.card}>
        <Button variant="danger" fullWidth onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.surface} />
          <Text style={{ marginLeft: Spacing.sm, fontSize: 16, fontWeight: '600' }}>Sign Out</Text>
        </Button>
      </Card>

      {/* Version Info */}
      <View style={styles.versionInfo}>
        <Text style={styles.versionText}>Yatrik Fleet v1.0.0</Text>
        <Text style={styles.versionText}>Build: {new Date().getFullYear()}</Text>
      </View>
    </ScrollView>
  )
}

function DetailRow({ label, value, icon, badgeTone, isBoolean }: {
  label: string
  value: string
  icon: string
  badgeTone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info'
  isBoolean?: boolean
}) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon as any} size={22} color={Colors.ink500} style={styles.icon} />
      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        {isBoolean ? (
          <Badge tone={(value === 'Yes' ? 'success' : 'danger')}>{value}</Badge>
        ) : badgeTone ? (
          <Badge tone={badgeTone}>{value}</Badge>
        ) : (
          <Text style={styles.detailValue}>{value}</Text>
        )}
      </View>
    </View>
  )
}

const USER_ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  SUPER_ADMIN: { bg: Colors.dangerLight, color: Colors.danger },
  ADMIN: { bg: Colors.warningLight, color: Colors.warning },
  FLEET_OWNER: { bg: Colors.infoLight, color: Colors.brand600 },
  DRIVER: { bg: Colors.successLight, color: Colors.success },
  ACCOUNTANT: { bg: Colors.brand50, color: Colors.brand600 },
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  card: {
    marginBottom: Spacing.md,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '600',
    color: Colors.ink900,
    marginBottom: Spacing.xs,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.ink200,
    marginVertical: Spacing.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink700,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  detailsSection: {
    gap: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  icon: {
    width: 28,
    textAlign: 'center',
  },
  detailContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontSize: 14,
    color: Colors.ink600,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  versionInfo: {
    alignItems: 'center',
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  versionText: {
    fontSize: 12,
    color: Colors.ink400,
  },
})