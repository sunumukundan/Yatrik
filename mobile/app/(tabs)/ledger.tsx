/**
 * Mobile Ledger page - matches web LedgerPage.tsx
 * Party list with balances, reminders, detail modal with entries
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
  Colors,
  Spacing,
  BorderRadius,
  Typography,
  MoneyInput,
} from '@/components/ui'
import { useParties, useParty, usePartyEntries, usePartyReminders, useInvalidateLedger } from '@/lib/queries'
import { prettyDate, formatMoney, generateClientRef, parseMoneyToPaise } from '@/lib/utils'
import type { LedgerEntry, EntryType as ApiEntryType, PartyType as ApiPartyType, Party, PaymentReminder } from '@/types'

type PartyType = 'CUSTOMER' | 'SUPPLIER' | 'DRIVER'
type EntryType = 'DEBIT' | 'CREDIT'

const PARTY_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'SUPPLIER', label: 'Supplier' },
  { value: 'DRIVER', label: 'Driver' },
]

const ENTRY_TYPE_OPTIONS = [
  { value: 'DEBIT', label: 'Debit' },
  { value: 'CREDIT', label: 'Credit' },
]

const REMINDER_TYPE_OPTIONS = [
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'SMS', label: 'SMS' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'CALL', label: 'Call' },
]

export default function LedgerPage() {
  const { session } = useAuth()
  const canManage = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'].includes(session?.role ?? '')
  const router = useRouter()
  const invalidateLedger = useInvalidateLedger()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEntryModal, setShowEntryModal] = useState(false)
  const [showReminderModal, setShowReminderModal] = useState(false)

  // Create form state
  const [formName, setFormName] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formGstNo, setFormGstNo] = useState('')
  const [formAddress, setFormAddress] = useState('')
  const [formType, setFormType] = useState<PartyType>('CUSTOMER')
  const [formOpeningBalance, setFormOpeningBalance] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Entry form state
  const [entryType, setEntryType] = useState<EntryType>('CREDIT')
  const [entryAmount, setEntryAmount] = useState('')
  const [entryDescription, setEntryDescription] = useState('')
  const [entryReference, setEntryReference] = useState('')
  const [isEntrySubmitting, setIsEntrySubmitting] = useState(false)

  // Reminder form state
  const [reminderType, setReminderType] = useState('WHATSAPP')
  const [reminderMessage, setReminderMessage] = useState('')
  const [isReminderSubmitting, setIsReminderSubmitting] = useState(false)

  // Fetch data
  const partiesQuery = useParties()
  const parties = partiesQuery.data ?? []
  const isLoading = partiesQuery.isLoading

  const filteredParties = parties.filter((p) => {
    if (typeFilter && p.type !== typeFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return p.name.toLowerCase().includes(q) || p.phone?.toLowerCase().includes(q) || p.gstNo?.toLowerCase().includes(q)
  })

  const handleCreateSubmit = async () => {
    if (!formName.trim() || !formType) {
      setFormError('Name and type are required')
      return
    }
    setIsSubmitting(true)
    setFormError(null)
    try {
      await fetch('/ledger/parties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName.trim(),
          phone: formPhone.trim() || null,
          email: formEmail.trim() || null,
          gstNo: formGstNo.trim() || null,
          address: formAddress.trim() || null,
          type: formType,
          openingBalance: parseMoneyToPaise(formOpeningBalance || '0'),
        }),
      })
      setShowCreateModal(false)
      resetForm()
      invalidateLedger()
    } catch (err: any) {
      setFormError(err.message || 'Failed to create party')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddEntry = async () => {
    if (!selectedPartyId || !entryType || !entryAmount) {
      return
    }
    setIsEntrySubmitting(true)
    try {
      await fetch(`/ledger/parties/${selectedPartyId}/entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryType: entryType,
          amount: parseMoneyToPaise(entryAmount),
          note: entryDescription.trim() || null,
          reference: entryReference.trim() || null,
          clientRef: generateClientRef('entry'),
        }),
      })
      setShowEntryModal(false)
      resetEntryForm()
      invalidateLedger()
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add entry')
    } finally {
      setIsEntrySubmitting(false)
    }
  }

  const handleSendReminder = async () => {
    if (!selectedPartyId || !reminderType || !reminderMessage.trim()) {
      return
    }
    setIsReminderSubmitting(true)
    try {
      await fetch(`/ledger/parties/${selectedPartyId}/reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: reminderType,
          message: reminderMessage.trim(),
        }),
      })
      setShowReminderModal(false)
      resetReminderForm()
      invalidateLedger()
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send reminder')
    } finally {
      setIsReminderSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormName('')
    setFormPhone('')
    setFormEmail('')
    setFormGstNo('')
    setFormAddress('')
    setFormType('CUSTOMER')
    setFormOpeningBalance('')
    setFormError(null)
  }

  const resetEntryForm = () => {
    setEntryType('CREDIT')
    setEntryAmount('')
    setEntryDescription('')
    setEntryReference('')
  }

  const resetReminderForm = () => {
    setReminderType('WHATSAPP')
    setReminderMessage('')
  }

  const getBalanceTone = (balance: number) => {
    if (balance > 0) return 'success'
    if (balance < 0) return 'danger'
    return 'neutral'
  }

  const formatBalance = (balance: number) => {
    const prefix = balance > 0 ? '+' : ''
    return prefix + formatMoney(balance)
  }

  if (isLoading) return <LoadingState label="Loading ledger…" />

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Ledger"
        description={`${parties.length} part${parties.length !== 1 ? 'ies' : 'y'}`}
        actions={canManage && (
          <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
            <Ionicons name="add" size={18} color={Colors.surface} />
            Add Party
          </Button>
        )}
      />

      {/* Search and Filter */}
      <Card style={styles.filterCard}>
        <Input
          label="Search"
          placeholder="Search by name, phone, GST..."
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        <OptionSelect
          value={typeFilter}
          onChange={setTypeFilter}
          options={PARTY_TYPE_OPTIONS}
          placeholder="All Types"
        />
      </Card>

      {/* Party List */}
      {filteredParties.length === 0 ? (
        <Card style={styles.emptyCard}>
          <EmptyState
            title={parties.length ? 'No parties match' : 'No parties yet'}
            description={parties.length ? 'Try a different search term or clear the filters.' : 'Add your first party to start tracking balances.'}
            action={canManage && (
              <Button variant="primary" onPress={() => { resetForm(); setShowCreateModal(true); }}>
                Add Party
              </Button>
            )}
          />
        </Card>
      ) : (
        <Card style={styles.listCard}>
          {filteredParties.map((party) => {
            const balance = party.currentBalance ?? 0
            const tone = getBalanceTone(balance)
            return (
              <TouchableOpacity
                key={party.id}
                style={styles.listItem}
                onPress={() => setSelectedPartyId(party.id)}
                activeOpacity={0.85}
              >
                <View style={styles.listItemLeft}>
                  <View style={[styles.partyIcon, { backgroundColor: PARTY_TYPE_COLORS[party.type]?.bg || Colors.brand50 }]}>
                    <Ionicons name={(PARTY_TYPE_COLORS[party.type]?.icon || 'person-outline') as any} size={24} color={PARTY_TYPE_COLORS[party.type]?.color || Colors.brand600} />
                  </View>
                  <View style={styles.listItemText}>
                    <View style={styles.listItemHeader}>
                      <Text style={styles.listItemName}>{party.name}</Text>
                      <Badge tone={PARTY_TYPE_TONE[party.type] ?? 'neutral'}>{party.type}</Badge>
                    </View>
                    {party.phone && <Text style={styles.listItemSubtitle}>{party.phone}</Text>}
                    {party.gstNo && <Text style={styles.listItemGst}>GST: {party.gstNo}</Text>}
                    <View style={styles.listItemBalance}>
                      <Text style={[styles.balanceLabel, { color: tone === 'success' ? Colors.success : tone === 'danger' ? Colors.danger : Colors.ink700 }]}>
                        Balance: {formatMoney(balance)}
                      </Text>
                      <Text style={styles.balanceSub}>{balance > 0 ? 'Receivable' : balance < 0 ? 'Payable' : 'Settled'}</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color={Colors.ink400} />
              </TouchableOpacity>
            )
          })}
        </Card>
      )}

      {/* Create Party Modal */}
      {showCreateModal && (
        <PartyFormModal
          title="Add Party"
          name={formName}
          setName={setFormName}
          phone={formPhone}
          setPhone={setFormPhone}
          email={formEmail}
          setEmail={setFormEmail}
          gstNo={formGstNo}
          setGstNo={setFormGstNo}
          address={formAddress}
          setAddress={setFormAddress}
          type={formType}
          setType={setFormType}
          openingBalance={formOpeningBalance}
          setOpeningBalance={setFormOpeningBalance}
          error={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleCreateSubmit}
          onClose={() => { setShowCreateModal(false); resetForm(); }}
        />
      )}

      {/* Party Detail Modal */}
      {selectedPartyId && (
        <PartyDetailModal
          partyId={selectedPartyId}
          onClose={() => setSelectedPartyId(null)}
          onAddEntry={() => { setShowEntryModal(true); resetEntryForm(); }}
          onSendReminder={() => { setShowReminderModal(true); resetReminderForm(); }}
        />
      )}

      {/* Add Entry Modal */}
      {showEntryModal && selectedPartyId && (
        <EntryModal
          partyId={selectedPartyId}
          entryType={entryType}
          setEntryType={setEntryType}
          entryAmount={entryAmount}
          setEntryAmount={setEntryAmount}
          entryDescription={entryDescription}
          setEntryDescription={setEntryDescription}
          entryReference={entryReference}
          setEntryReference={setEntryReference}
          isSubmitting={isEntrySubmitting}
          onSubmit={handleAddEntry}
          onClose={() => { setShowEntryModal(false); resetEntryForm(); }}
        />
      )}

      {/* Send Reminder Modal */}
      {showReminderModal && selectedPartyId && (
        <ReminderModal
          partyId={selectedPartyId}
          reminderType={reminderType}
          setReminderType={setReminderType}
          reminderMessage={reminderMessage}
          setReminderMessage={setReminderMessage}
          isSubmitting={isReminderSubmitting}
          onSubmit={handleSendReminder}
          onClose={() => { setShowReminderModal(false); resetReminderForm(); }}
        />
      )}
    </ScrollView>
  )
}

function PartyFormModal({ title, name, setName, phone, setPhone, email, setEmail, gstNo, setGstNo, address, setAddress, type, setType, openingBalance, setOpeningBalance, error, isSubmitting, onSubmit, onClose }: any) {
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
          label="Party Name"
          placeholder="ABC Logistics"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          required
        />
        <OptionSelect
          label="Type"
          value={type}
          onChange={setType}
          options={PARTY_TYPE_OPTIONS.filter(o => o.value)}
          placeholder="Select type"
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
        <Input
          label="Email"
          placeholder="contact@abc.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Input
          label="GST Number"
          placeholder="27AABCU1234F1Z5"
          value={gstNo}
          onChangeText={setGstNo}
          autoCapitalize="characters"
        />
        <Input
          label="Address"
          placeholder="123 Business Park, Mumbai"
          value={address}
          onChangeText={setAddress}
          autoCapitalize="words"
          multiline
          numberOfLines={3}
        />
        <MoneyInput
          label="Opening Balance"
          placeholder="0.00"
          value={openingBalance}
          onChange={setOpeningBalance}
          hint="Positive = receivable, Negative = payable"
        />
        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            Create Party
          </Button>
        </View>
      </ScrollView>
    </View>
  )
}

function PartyDetailModal({ partyId, onClose, onAddEntry, onSendReminder }: any) {
  const partyQuery = useParty(partyId)
  const entriesQuery = usePartyEntries(partyId)
  const remindersQuery = usePartyReminders(partyId)
  const party = partyQuery.data
  const entries = entriesQuery.data ?? []
  const reminders = remindersQuery.data ?? []

  if (partyQuery.isLoading) {
    return (
      <View style={styles.formModal}>
        <View style={styles.formModalHeader}>
          <Text style={styles.formModalTitle}>Party Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
            <Ionicons name="close" size={24} color={Colors.ink500} />
          </TouchableOpacity>
        </View>
        <View style={styles.formModalBody}>
          <LoadingState label="Loading party details…" />
        </View>
      </View>
    )
  }

  if (!party) {
    return (
      <View style={styles.formModal}>
        <View style={styles.formModalHeader}>
          <Text style={styles.formModalTitle}>Party Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
            <Ionicons name="close" size={24} color={Colors.ink500} />
          </TouchableOpacity>
        </View>
        <View style={styles.formModalBody}>
          <EmptyState title="Party not found" />
        </View>
      </View>
    )
  }

  const balance = party.currentBalance ?? 0
  const balanceTone = balance > 0 ? 'success' : balance < 0 ? 'danger' : 'neutral'

  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>{party.name}</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        {/* Header Info */}
        <View style={styles.detailHeader}>
          <View style={[styles.detailIcon, { backgroundColor: PARTY_TYPE_COLORS[party.type]?.bg || Colors.brand50 }]}>
            <Ionicons name={(PARTY_TYPE_COLORS[party.type]?.icon || 'person-outline') as any} size={28} color={PARTY_TYPE_COLORS[party.type]?.color || Colors.brand600} />
          </View>
          <View style={styles.detailHeaderText}>
            <View style={styles.detailHeaderRow}>
              <Badge tone={PARTY_TYPE_TONE[party.type] ?? 'neutral'} style={styles.detailBadge}>{party.type}</Badge>
              <Badge tone={balanceTone} style={styles.detailBadge}>{formatMoney(balance)}</Badge>
            </View>
            {party.phone && <Text style={styles.detailPhone}>{party.phone}</Text>}
            {party.gstNo && <Text style={styles.detailGst}>GST: {party.gstNo}</Text>}
          </View>
        </View>

        {/* Entries */}
        <View style={styles.detailSection}>
          <View style={styles.detailSectionHeader}>
            <SectionTitle children="Entries" />
            <Button variant="ghost" size="sm" onPress={onAddEntry}>
              <Ionicons name="add" size={16} color={Colors.brand600} />
              Add Entry
            </Button>
          </View>
          {entries.length === 0 ? (
            <Text style={styles.emptyDetailText}>No entries yet</Text>
          ) : (
            <View style={styles.entryList}>
              {entries.map((entry: LedgerEntry) => (
                <View key={entry.id} style={styles.entryItem}>
                  <View style={styles.entryInfo}>
                    <View style={styles.entryHeader}>
                      <Text style={styles.entryType}>{entry.entryType}</Text>
                      <Badge tone={ENTRY_TYPE_TONE[entry.entryType] ?? 'neutral'}>{entry.entryType}</Badge>
                    </View>
                    {entry.note && <Text style={styles.entryDesc}>{entry.note}</Text>}
                    {entry.reference && <Text style={styles.entryRef}>Ref: {entry.reference}</Text>}
                    <Text style={styles.entryDate}>{prettyDate(entry.entryDate)}</Text>
                  </View>
                  <Text style={[
                    styles.entryAmount,
                    entry.entryType === 'CREDIT' ? styles.entryAmountPositive : styles.entryAmountNegative
                  ]}>
                    {entry.entryType === 'DEBIT' ? '-' : '+'}{formatMoney(entry.amount)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Reminders */}
        <View style={styles.detailSection}>
          <View style={styles.detailSectionHeader}>
            <SectionTitle children="Reminders" />
            <Button variant="ghost" size="sm" onPress={onSendReminder}>
              <Ionicons name="send-outline" size={16} color={Colors.brand600} />
              Send Reminder
            </Button>
          </View>
          {reminders.length === 0 ? (
            <Text style={styles.emptyDetailText}>No reminders sent</Text>
          ) : (
            <View style={styles.reminderList}>
              {reminders.map((reminder) => (
                <View key={reminder.id} style={styles.reminderItem}>
                  <View style={styles.reminderInfo}>
                    <View style={styles.reminderHeader}>
                      <Text style={styles.reminderType}>{reminder.type}</Text>
                      <Badge tone={REMINDER_TYPE_TONE[reminder.type] ?? 'neutral'}>{reminder.type}</Badge>
                    </View>
                    <Text style={styles.reminderMessage}>{reminder.message}</Text>
                    <Text style={styles.reminderDate}>{prettyDate(reminder.sentAt)}</Text>
                    {reminder.status && (
                      <Badge tone={reminder.status === 'SENT' ? 'success' : reminder.status === 'FAILED' ? 'danger' : 'warning'} style={styles.reminderStatus}>
                        {reminder.status}
                      </Badge>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

function EntryModal({ partyId, entryType, setEntryType, entryAmount, setEntryAmount, entryDescription, setEntryDescription, entryReference, setEntryReference, isSubmitting, onSubmit, onClose }: any) {
  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>Add Entry</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        <OptionSelect
          label="Type"
          value={entryType}
          onChange={(v) => setEntryType(v as EntryType)}
          options={ENTRY_TYPE_OPTIONS}
          placeholder="Select entry type"
        />
        <MoneyInput
          label="Amount"
          placeholder="0.00"
          value={entryAmount}
          onChange={setEntryAmount}
          required
        />
        <Input
          label="Description"
          placeholder="Payment for invoice #123"
          value={entryDescription}
          onChangeText={setEntryDescription}
        />
        <Input
          label="Reference"
          placeholder="INV-2024-001, Cheque #456"
          value={entryReference}
          onChangeText={setEntryReference}
          hint="Optional: invoice number, cheque number, etc."
        />
        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            Add Entry
          </Button>
        </View>
      </ScrollView>
    </View>
  )
}

function ReminderModal({ partyId, reminderType, setReminderType, reminderMessage, setReminderMessage, isSubmitting, onSubmit, onClose }: any) {
  return (
    <View style={styles.formModal}>
      <View style={styles.formModalHeader}>
        <Text style={styles.formModalTitle}>Send Reminder</Text>
        <TouchableOpacity onPress={onClose} style={styles.formModalClose}>
          <Ionicons name="close" size={24} color={Colors.ink500} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.formModalBody} contentContainerStyle={styles.formModalContent} keyboardShouldPersistTaps="handled">
        <OptionSelect
          label="Channel"
          value={reminderType}
          onChange={setReminderType}
          options={REMINDER_TYPE_OPTIONS}
          placeholder="Select channel"
        />
        <Input
          label="Message"
          placeholder="Dear {name}, your outstanding balance is {balance}. Please clear at earliest."
          value={reminderMessage}
          onChangeText={setReminderMessage}
          multiline
          numberOfLines={4}
          required
          hint="Use {name} and {balance} placeholders"
        />
        <View style={styles.formModalActions}>
          <Button variant="ghost" onPress={onClose} disabled={isSubmitting} style={styles.formActionButton}>
            Cancel
          </Button>
          <Button variant="primary" onPress={onSubmit} loading={isSubmitting} style={styles.formActionButton}>
            Send Reminder
          </Button>
        </View>
      </ScrollView>
    </View>
  )
}

// Party type colors and tones
type PartyTypeKey = 'CUSTOMER' | 'SUPPLIER' | 'DRIVER'

const PARTY_TYPE_COLORS: Record<PartyTypeKey, { bg: string; color: string; icon: string }> = {
  CUSTOMER: { bg: Colors.infoLight, color: Colors.brand600, icon: 'business-outline' },
  SUPPLIER: { bg: Colors.warningLight, color: Colors.warning, icon: 'storefront-outline' },
  DRIVER: { bg: Colors.brand50, color: Colors.brand600, icon: 'person-outline' },
}

const PARTY_TYPE_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  CUSTOMER: 'info',
  SUPPLIER: 'warning',
  DRIVER: 'neutral',
}

const ENTRY_TYPE_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  DEBIT: 'danger',
  CREDIT: 'success',
}

const REMINDER_TYPE_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  WHATSAPP: 'success',
  SMS: 'info',
  EMAIL: 'neutral',
  CALL: 'warning',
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
  partyIcon: {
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
  listItemGst: {
    fontSize: 12,
    color: Colors.ink400,
    marginTop: 1,
    fontFamily: 'monospace',
  },
  listItemBalance: {
    marginTop: 4,
    gap: 2,
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  balanceSub: {
    fontSize: 11,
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
  detailHeader: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  detailIcon: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailHeaderText: {
    flex: 1,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  detailBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  detailPhone: {
    fontSize: 13,
    color: Colors.ink600,
    marginTop: 2,
  },
  detailGst: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  detailAddress: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
  },
  detailSection: {
    marginBottom: Spacing.lg,
  },
  detailSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  entryList: {
    gap: Spacing.sm,
  },
  entryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.ink50,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.ink200,
  },
  entryInfo: {
    flex: 1,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  entryType: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  entryDesc: {
    fontSize: 12,
    color: Colors.ink600,
    marginTop: 2,
  },
  entryRef: {
    fontSize: 11,
    color: Colors.ink400,
    marginTop: 1,
    fontFamily: 'monospace',
  },
  entryDate: {
    fontSize: 11,
    color: Colors.ink400,
    marginTop: 2,
  },
  entryAmount: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  entryAmountPositive: {
    color: Colors.success,
  },
  entryAmountNegative: {
    color: Colors.danger,
  },
  reminderList: {
    gap: Spacing.sm,
  },
  reminderItem: {
    padding: Spacing.md,
    backgroundColor: Colors.ink50,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.ink200,
  },
  reminderInfo: {
    flex: 1,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  reminderType: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  reminderMessage: {
    fontSize: 13,
    color: Colors.ink700,
    marginTop: 2,
  },
  reminderDate: {
    fontSize: 11,
    color: Colors.ink400,
    marginTop: 2,
  },
  reminderStatus: {
    marginTop: Spacing.sm,
    alignSelf: 'flex-start',
  },
  emptyDetailText: {
    fontSize: 14,
    color: Colors.ink400,
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
})