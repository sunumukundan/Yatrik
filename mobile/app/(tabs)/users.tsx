/**
 * Mobile Users page - matches web UsersPage.tsx
 * User management for ADMIN and SUPER_ADMIN roles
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
  USER_ROLE_TONE,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
} from '@/components/ui'
import { useUsers, useInvalidateUsers } from '@/lib/queries'
import { prettyDate } from '@/lib/utils'

const ROLE_OPTIONS = [
  { value: '', label: 'All Roles' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'FLEET_OWNER', label: 'Fleet Owner' },
  { value: 'DRIVER', label: 'Driver' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' },
]

export default function UsersPage() {
  const { session } = useAuth()
  const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(session?.role ?? '')
  const router = useRouter()
  const invalidateAuth = useInvalidateUsers()

  if (!isAdmin) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <PageHeader title="Users" description="Access restricted" />
        <Card style={styles.emptyCard}>
          <EmptyState
            title="Access Denied"
            description="You don't have permission to manage users."
            icon={<Ionicons name="lock-closed-outline" size={48} color={Colors.ink400} />}
          />
        </Card>
      </ScrollView>
    )
  }

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  // Form state
  const [formEmail, setFormEmail] = useState('')
  const [formName, setFormName] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formRole, setFormRole] = useState('DRIVER')
  const [formOrgId, setFormOrgId] = useState('')
  const [formPassword, setFormPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Edit form state
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editRole, setEditRole] = useState('')
  const [editStatus, setEditStatus] = useState('')
  const [editOrgId, setEditOrgId] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [isEditSubmitting, setIsEditSubmitting] = useState(false)

  // Fetch data
  const usersQuery = useUsers()
  const users = usersQuery.data ?? []
  const isLoading = usersQuery.isLoading

  const filteredUsers = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false
    if (statusFilter && u.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.phone?.toLowerCase().includes(q)
  })

  const handleCreateSubmit = async () => {
    if (!formEmail.trim() || !formName.trim() || !formRole || !formPassword) {
      setFormError('All required fields must be filled')
      return
    }
    if (formPassword.length < 8) {
      setFormError('Password must be at least 8 characters')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      await fetch('/auth/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formEmail.trim(),
          name: formName.trim(),
          phone: formPhone.trim() || null,
          role: formRole,
          orgId: formOrgId || null,
          password: formPassword,
        }),
      })
      setShowCreateModal(false)
      resetForm()
      invalidateAuth()
    } catch (err: any) {
      setFormError(err.message || 'Failed to create user')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditSubmit = async () => {
    if (!selectedUserId) return
    setIsEditSubmitting(true)
    setEditError(null)
    try {
      const body: any = {}
      if (editName) body.name = editName
      if (editPhone) body.phone = editPhone
      if (editRole) body.role = editRole
      if (editStatus) body.status = editStatus
      if (editOrgId) body.orgId = editOrgId

      await fetch(`/auth/users/${selectedUserId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      setShowEditModal(false)
      resetEditForm()
      invalidateAuth()
      setSelectedUserId(null)
    } catch (err: any) {
      setEditError(err.message || 'Failed to update user')
    } finally {
      setIsEditSubmitting(false)
    }
  }

  const handleResetPassword = async (userId: string) => {
    Alert.alert('Reset Password', 'Enter new password for this user', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        onPress: async () => {
          // In a real app, show a password input modal
          Alert.alert('Info', 'Password reset would be implemented with a modal input.')
        }
      }
    ])
  }

  const handleDeactivate = async (userId: string) => {
    Alert.alert('Deactivate User', 'Are you sure you want to deactivate this user?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          try {
            await fetch(`/auth/users/${userId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'INACTIVE' }),
            })
            invalidateAuth()
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to deactivate user')
          }
        }
      }
    ])
  }

  const resetForm = () => {
    setFormEmail('')
    setFormName('')
    setFormPhone('')
    setFormRole('DRIVER')
    setFormOrgId('')
    setFormPassword('')
    setFormError(null)
  }

  const resetEditForm = () => {
    setEditName('')
    setEditPhone('')
    setEditRole('')
    setEditStatus('')
    setEditOrgId('')
    setEditError(null)
  }

  const openEditModal = (user: any) => {
    setEditName(user.name)
    setEditPhone(user.phone ?? '')
    setEditRole(user.role)
    setEditStatus(user.status)
    setEditOrgId(user.orgId ?? '')
    setShowEditModal(true)
  }

  if (isLoading) return <LoadingState label="Loading users…" />

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Users"
        description={`${users.length} user${users.length !== 1 ? 's' : ''}`}
        actions={
          <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
            <Ionicons name="add" size={18} color={Colors.surface} />
            Add User
          </Button>
        }
      />

      {/* Search and Filters */}
      <Card style={styles.filterCard}>
        <Input
          label="Search"
          placeholder="Search by name, email, phone..."
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        <View style={styles.filterRow}>
          <OptionSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_OPTIONS}
            placeholder="All Roles"
          />
          <OptionSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
            placeholder="All Statuses"
          />
        </View>
      </Card>

      {/* Users List */}
      {filteredUsers.length === 0 ? (
        <Card style={styles.emptyCard}>
          <EmptyState
            title={users.length ? 'No users match' : 'No users yet'}
            description={users.length ? 'Try a different search term or clear the filters.' : 'Add your first user to get started.'}
            action={
              <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
                Add User
              </Button>
            }
          />
        </Card>
      ) : (
        <Card style={styles.listCard}>
          {filteredUsers.map((user) => (
            <TouchableOpacity
              key={user.id}
              style={styles.listItem}
              onPress={() => { setSelectedUserId(user.id); openEditModal(user); }}
              activeOpacity={0.85}
            >
              <View style={styles.listItemLeft}>
                <View style={[
                  styles.userAvatar,
                  { backgroundColor: USER_ROLE_COLORS[user.role]?.bg || Colors.brand50 }
                ]}>
                  <Text style={[
                    styles.userAvatarText,
                    { color: USER_ROLE_COLORS[user.role]?.color || Colors.brand600 }
                  ]}>
                    {user.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.listItemText}>
                  <View style={styles.listItemHeader}>
                    <Text style={styles.listItemName}>{user.name}</Text>
                    <Badge tone={USER_ROLE_TONE[user.role] ?? 'neutral'}>{user.role}</Badge>
                  </View>
                  <Text style={styles.listItemEmail}>{user.email}</Text>
                  {user.phone && <Text style={styles.listItemPhone}>{user.phone}</Text>}
                  <View style={styles.listItemMeta}>
                    <Badge tone={user.status === 'ACTIVE' ? 'success' : 'danger'}>
                      {user.status}
                    </Badge>
                  </View>
                </View>
              </View>
              <View style={styles.listItemActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={(e) => { e.stopPropagation(); handleResetPassword(user.id); }}
                >
                  <Ionicons name="key-outline" size={20} color={Colors.warning} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={(e) => { e.stopPropagation(); handleDeactivate(user.id); }}
                >
                  <Ionicons name={user.status === 'ACTIVE' ? 'pause-circle-outline' : 'play-circle-outline'} size={20} color={Colors.danger} />
                </TouchableOpacity>
                <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
              </View>
            </TouchableOpacity>
          ))}
        </Card>
      )}

      {/* Create User Modal */}
      {showCreateModal && (
        <UserFormModal
          title="Add User"
          email={formEmail}
          setEmail={setFormEmail}
          name={formName}
          setName={setFormName}
          phone={formPhone}
          setPhone={setFormPhone}
          role={formRole}
          setRole={setFormRole}
          orgId={formOrgId}
          setOrgId={setFormOrgId}
          password={formPassword}
          setPassword={setFormPassword}
          error={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleCreateSubmit}
          onClose={() => { setShowCreateModal(false); resetForm(); }}
          isEdit={false}
        />
      )}

      {/* Edit User Modal */}
      {showEditModal && (
        <UserFormModal
          title="Edit User"
          email=""
          setEmail={() => {}}
          name={editName}
          setName={setEditName}
          phone={editPhone}
          setPhone={setEditPhone}
          role={editRole}
          setRole={setEditRole}
          orgId={editOrgId}
          setOrgId={setEditOrgId}
          password=""
          setPassword={() => {}}
          error={editError}
          isSubmitting={isEditSubmitting}
          onSubmit={handleEditSubmit}
          onClose={() => { setShowEditModal(false); resetEditForm(); }}
          isEdit={true}
          status={editStatus}
          setStatus={setEditStatus}
        />
      )}
    </ScrollView>
  )
}

function UserFormModal({ title, email, setEmail, name, setName, phone, setPhone, role, setRole, orgId, setOrgId, password, setPassword, error, isSubmitting, onSubmit, onClose, isEdit, status, setStatus }: any) {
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
        {!isEdit && (
          <Input
            label="Email"
            placeholder="user@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            required
          />
        )}
        <Input
          label="Full Name"
          placeholder="Rajesh Kumar"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          autoComplete="name"
          required
        />
        <Input
          label="Phone"
          placeholder="+91 98765 43210"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        <OptionSelect
          label="Role"
          value={role}
          onChange={setRole}
          options={ROLE_OPTIONS.filter(o => o.value)}
          placeholder="Select role"
          required
        />
        {isEdit && status && (
          <OptionSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={STATUS_OPTIONS.filter(o => o.value)}
            placeholder="Select status"
          />
        )}
        <Input
          label="Organisation ID"
          placeholder="Optional: assign to organisation"
          value={orgId}
          onChangeText={setOrgId}
          hint="Leave blank for no organisation"
        />
        {!isEdit && (
          <Input
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={true}
            autoComplete="new-password"
            required
            hint="At least 8 characters"
          />
        )}
        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            {isEdit ? 'Save Changes' : 'Create User'}
          </Button>
        </View>
      </ScrollView>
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
  filterCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  searchInput: {
    marginBottom: Spacing.md,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  filterSelect: {
    flex: 1,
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
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: {
    fontSize: 18,
    fontWeight: '700',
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
  listItemEmail: {
    fontSize: 13,
    color: Colors.ink500,
    marginTop: 2,
  },
  listItemPhone: {
    fontSize: 12,
    color: Colors.ink400,
    marginTop: 1,
  },
  listItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  listItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  actionButton: {
    padding: Spacing.xs,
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